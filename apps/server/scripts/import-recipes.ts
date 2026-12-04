import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { loadAliasMap } from '../src/ingredient-masters/alias-map.js';
import {
  buildRecipe,
  type CookRow,
  saveRecipes,
  selectRecipes,
} from '../src/recipes/import-recipes.js';

// 식품안전나라 레시피를 받아 시연용 200개를 골라 저장한다. 몇 번 돌려도 같은 결과(sourceId로 덮어씀).
// 실행: npm run recipes:import (마스터 재료 시드를 먼저: npm run db:seed)
const QUOTA = { 밥: 40, '국&찌개': 40, 일품: 50, 반찬: 50, 후식: 20 };
const PAGE = 1000; // API가 한 번에 주는 최대 건수

const key = process.env.FOOD_SAFETY_API_KEY?.trim();
if (!key) {
  console.error('apps/server/.env의 FOOD_SAFETY_API_KEY가 비어 있습니다');
  process.exit(1);
}

async function fetchAll(): Promise<CookRow[]> {
  const rows: CookRow[] = [];
  for (let start = 1; ; start += PAGE) {
    const url = `https://openapi.foodsafetykorea.go.kr/api/${key}/COOKRCP01/json/${start}/${start + PAGE - 1}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    // 주소에 키가 들어 있어 오류에도 주소는 찍지 않는다
    if (!res.ok) throw new Error(`식품안전나라 응답 ${res.status}`);
    const body = (await res.json()) as {
      COOKRCP01?: {
        total_count: string;
        row?: CookRow[];
        RESULT: { CODE: string; MSG: string };
      };
    };
    const page = body.COOKRCP01;
    if (!page || page.RESULT.CODE !== 'INFO-000')
      throw new Error(
        `식품안전나라 오류: ${page?.RESULT.MSG ?? '알 수 없는 응답'}`,
      );
    rows.push(...(page.row ?? []));
    if (rows.length >= Number(page.total_count) || !page.row?.length)
      return rows;
  }
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  const aliases = await loadAliasMap(prisma);
  if (aliases.size === 0)
    throw new Error(
      '마스터 재료가 없습니다. npm run db:seed를 먼저 실행하세요',
    );
  const rows = await fetchAll();
  const built = rows.map((r) => buildRecipe(r, aliases));
  const picked = selectRecipes(built, QUOTA);
  // 아래에서 목록에 없는 레시피를 지우므로, API가 이상하게 응답해 너무 적게 골랐으면 아무것도 바꾸지 않는다
  if (picked.length < 100)
    throw new Error(
      `고른 레시피가 ${picked.length}개뿐이라 저장을 멈춥니다 (100개 이상 필요)`,
    );
  await saveRecipes(prisma, picked);
  // 이번에 고르지 않은 예전 레시피는 지운다 (DB = 이번 목록). 재료는 cascade로 같이 지워진다
  // shortcut: 장보기의 fromRecipeId는 FK가 없어 지운 레시피를 가리킬 수 있다, 장보기 API(B9) 때 null 처리
  const removed = await prisma.recipe.deleteMany({
    where: { sourceId: { notIn: picked.map((r) => r.sourceId) } },
  });

  const byCategory = Object.fromEntries(
    Object.keys(QUOTA).map((c) => [
      c,
      picked.filter((r) => r.category === c).length,
    ]),
  );
  const unknown = new Map<string, number>();
  for (const r of picked)
    for (const i of r.ingredients)
      if (!aliases.has(i.name))
        unknown.set(i.name, (unknown.get(i.name) ?? 0) + 1);
  console.log(
    `받은 레시피 ${rows.length}개, 못 읽은 조각이 있는 레시피 ${built.filter((r) => r.failed.length).length}개`,
  );
  console.log(
    `저장 ${picked.length}개, 예전 레시피 ${removed.count}개 지움:`,
    byCategory,
  );
  console.log(
    '마스터에 없는 재료 (많이 나온 순, 시드 보강용):',
    [...unknown]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40)
      .map(([n, c]) => `${n}(${c})`)
      .join(', '),
  );
} finally {
  await prisma.$disconnect();
}
