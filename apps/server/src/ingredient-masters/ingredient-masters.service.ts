import { BadRequestException, Injectable } from '@nestjs/common';
import type { IngredientMaster } from '@whateatoday/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { GENERIC_KINDS } from './generic.js';
import { allowedTypos, toJamo, typoDistance } from './jamo.js';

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

/** 오타 찾기 켜기·끄기 (#64): 없으면 켜짐, 'true'·'false'만 받고 그 밖이나 여러 번 오면 400 */
export function parseTypo(v: unknown): boolean {
  if (v === undefined || v === 'true') return true;
  if (v === 'false') return false;
  throw new BadRequestException('typo는 true 또는 false로 한 번만 보내 주세요');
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

type MasterDbRow = Omit<MasterRow, 'id'> & { id: number; typos: string[] };

const names = (r: MasterDbRow, withTypos = true) =>
  withTypos ? [r.name, ...r.aliases, ...r.typos] : [r.name, ...r.aliases];

// 오타 칸은 응답에 싣지 않는다 (packages/shared IngredientMaster 모양 그대로)
const toResponse = (r: MasterDbRow): MasterRow => ({
  id: String(r.id),
  name: r.name,
  category: r.category,
  shelfDays: r.shelfDays,
  aliases: r.aliases,
});

const TYPO_LIMIT = 5;

/** 오타 후보 (우ㅠ → 우유, ㄷ라걀 → 계란): 이름·별칭·오타 중 자모가 가장 덜 다른 것으로 재서 가까운 순 5개 */
export function findTypos<
  T extends { name: string; aliases: string[]; typos: string[] },
>(rows: T[], q: string): T[] {
  const query = toJamo(q);
  const max = allowedTypos(query);
  if (max === 0) return [];
  return rows
    .map((r) => ({
      r,
      d: Math.min(
        ...[r.name, ...r.aliases, ...r.typos].map((n) =>
          typoDistance(query, n),
        ),
      ),
    }))
    .filter(({ d }) => d <= max)
    .sort((a, b) => a.d - b.d || a.r.name.localeCompare(b.r.name, 'ko'))
    .slice(0, TYPO_LIMIT)
    .map(({ r }) => r);
}

@Injectable()
export class IngredientMastersService {
  constructor(private readonly prisma: PrismaService) {}

  async search(q: string, typo = true): Promise<IngredientMaster[]> {
    // 별칭은 배열 칸이라 DB에서 부분 검색이 안 된다: 전부 읽어 여기서 거른 뒤 정렬하고 자른다
    // 종류를 안 적은 이름(치즈·버섯·멸치·떡·육수)은 자동완성에서 빼서 사용자가 종류를 고르게 한다
    // shortcut: 마스터 100개 규모 가정, 수천 개를 넘으면 별칭을 검색용 칸·인덱스로 옮긴다
    const rows = (
      await this.prisma.ingredientMaster.findMany({
        select: {
          id: true,
          name: true,
          category: true,
          shelfDays: true,
          aliases: true,
          typos: true,
        },
      })
    ).filter((r) => !GENERIC_KINDS.has(r.name));
    const query = q.toLowerCase();
    // 오타 찾기를 끄면(#64) 오타 칸(dndb → 우유)도 보지 않는다
    const direct = rows.filter((r) =>
      names(r, typo).some((n) => n.toLowerCase().includes(query)),
    );
    // 글자가 그대로 맞는 게 하나도 없을 때만 오타로 찾는다: '배추'에 '부추'가 섞이지 않게
    // 오타 찾기를 끄면(#64) 글자가 맞는 것만
    return direct.length > 0 || !typo
      ? rankMasters(direct.map(toResponse), q)
      : findTypos(rows, q).map(toResponse);
  }
}
