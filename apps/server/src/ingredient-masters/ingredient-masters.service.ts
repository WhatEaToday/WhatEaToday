import { BadRequestException, Injectable } from '@nestjs/common';
import type { IngredientMaster } from '@whateatoday/shared';
import { PrismaService } from '../prisma/prisma.service.js';

const LIMIT = 20;

/** 검색어 검사: 비었으면 null(빈 결과), 여러 번 오거나(?q=a&q=b) 30자가 넘으면 400 */
export function parseQuery(q: unknown): string | null {
  if (q === undefined) return null;
  if (typeof q !== 'string')
    throw new BadRequestException('검색어는 하나만 보내 주세요');
  const s = q.trim();
  if (s.length > 30) throw new BadRequestException('검색어는 30자까지입니다');
  return s || null;
}

type MasterRow = Omit<IngredientMaster, 'aliases'> & { aliases: string[] };

/** 정확히 같음 → 앞부분이 같음 → 나머지 순, 같은 등급은 이름순으로 20개. 응답 별칭에서 자기 이름은 뺀다 */
export function rankMasters(rows: MasterRow[], q: string): IngredientMaster[] {
  const query = q.toLowerCase();
  const rank = (m: MasterRow) => {
    const names = [m.name, ...m.aliases].map((n) => n.toLowerCase());
    if (names.includes(query)) return 0;
    if (names.some((n) => n.startsWith(query))) return 1;
    return 2;
  };
  return rows
    .map((m) => ({ m, r: rank(m) }))
    .sort((a, b) => a.r - b.r || a.m.name.localeCompare(b.m.name, 'ko'))
    .slice(0, LIMIT)
    .map(({ m }) => ({ ...m, aliases: m.aliases.filter((a) => a !== m.name) }));
}

@Injectable()
export class IngredientMastersService {
  constructor(private readonly prisma: PrismaService) {}

  async search(q: string): Promise<IngredientMaster[]> {
    // 별칭은 배열 칸이라 DB에서 부분 검색이 안 된다: 전부 읽어 여기서 거른 뒤 정렬하고 자른다
    // shortcut: 마스터 93개 규모 가정, 수천 개를 넘으면 별칭을 검색용 칸·인덱스로 옮긴다
    const rows = await this.prisma.ingredientMaster.findMany({
      // 칸을 직접 고른다: 나중에 내부용 칸이 생겨도 응답에 섞이지 않게
      select: {
        id: true,
        name: true,
        category: true,
        shelfDays: true,
        aliases: true,
      },
    });
    const query = q.toLowerCase();
    return rankMasters(
      rows
        .filter((r) =>
          [r.name, ...r.aliases].some((n) => n.toLowerCase().includes(query)),
        )
        .map((r) => ({ ...r, id: String(r.id) })),
      q,
    );
  }
}
