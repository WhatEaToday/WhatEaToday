import type { PrismaClient } from '../generated/prisma/client.js';
import {
  type AliasMap,
  loadAliasMap,
  normalizeName,
} from '../ingredient-masters/alias-map.js';
import {
  type ParsedPart,
  parseParts,
  parsePiece,
  parseSteps,
  toHttps,
} from './parse-recipe.js';

/** 식품안전나라 COOKRCP01 한 줄 (쓰는 칸만) */
export type CookRow = {
  RCP_SEQ: string;
  RCP_NM: string;
  RCP_PAT2: string;
  RCP_PARTS_DTLS: string;
  ATT_FILE_NO_MAIN?: string;
} & Record<string, string | undefined>;

export interface BuiltRecipe {
  sourceId: string;
  title: string;
  /** 요리 종류 (밥, 국&찌개, 반찬, 일품, 후식). 고르는 데만 쓰고 저장하지 않는다 */
  category: string;
  imageUrl: string | null;
  steps: string[];
  ingredients: ParsedPart[];
  failed: string[];
  /** 기본 양념을 뺀 재료 중 마스터에 있는 비율 (0~1) */
  score: number;
}

// 거의 모든 집에 있어 추천 점수를 부풀리는 재료: 마스터 분류 '양념'과 물
const isBasic = (aliases: AliasMap, name: string) =>
  name === '물' || aliases.get(name)?.category === '양념';

/** 원문 한 줄을 저장할 모양으로: 재료 이름은 표준 이름으로, 원문 조각은 raw에 */
export function buildRecipe(row: CookRow, aliases: AliasMap): BuiltRecipe {
  const { items, failed } = parseParts(row.RCP_PARTS_DTLS ?? '', row.RCP_NM);
  const ingredients = items.map((p) => ({
    ...p,
    name: normalizeName(aliases, p.name),
  }));
  const main = [
    ...new Set(
      ingredients.map((i) => i.name).filter((n) => !isBasic(aliases, n)),
    ),
  ];
  return {
    sourceId: row.RCP_SEQ,
    title: row.RCP_NM.trim(),
    category: row.RCP_PAT2,
    imageUrl: toHttps(row.ATT_FILE_NO_MAIN),
    steps: parseSteps(row),
    ingredients,
    failed,
    score: main.length
      ? main.filter((n) => aliases.has(n)).length / main.length
      : 0,
  };
}

const CLEAN_NAME = /^[가-힣a-zA-Z ]+$/;

/**
 * 시연에 쓸 레시피를 고른다: 요리 종류마다 정한 개수까지, 점수 높은 순.
 * 사진·조리 순서가 없거나, 못 읽은 조각이 있거나, 이름이 지저분하거나(괄호·숫자), 재료가 2~15개가 아니면 뺀다.
 */
export function selectRecipes(
  recipes: BuiltRecipe[],
  quota: Record<string, number>,
): BuiltRecipe[] {
  const seen = new Set<string>();
  const usable = recipes
    .filter(
      (r) =>
        r.imageUrl &&
        r.steps.length > 0 &&
        r.failed.length === 0 &&
        r.ingredients.length >= 2 &&
        r.ingredients.length <= 15 &&
        r.ingredients.every((i) => CLEAN_NAME.test(i.name)),
    )
    .filter((r) => !seen.has(r.sourceId) && seen.add(r.sourceId))
    .sort(
      (a, b) =>
        b.score - a.score || a.ingredients.length - b.ingredients.length,
    );
  const count: Record<string, number> = {};
  return usable.filter((r) => {
    count[r.category] = (count[r.category] ?? 0) + 1;
    return count[r.category] <= (quota[r.category] ?? 0);
  });
}

/** sourceId 기준으로 덮어쓴다. 레시피마다 재료를 지우고 다시 넣어 몇 번 돌려도 같은 결과 */
export async function saveRecipes(
  prisma: PrismaClient,
  recipes: RecipeSnapshot[],
): Promise<void> {
  for (const r of recipes) {
    const data = { title: r.title, imageUrl: r.imageUrl, steps: r.steps };
    const ingredients = r.ingredients.map(({ name, amount, raw }) => ({
      name,
      amount,
      raw,
    }));
    await prisma.$transaction(
      async (tx) => {
        const saved = await tx.recipe.upsert({
          where: { sourceId: r.sourceId },
          update: data,
          create: { sourceId: r.sourceId, ...data },
        });
        await tx.recipeIngredient.deleteMany({ where: { recipeId: saved.id } });
        await tx.recipeIngredient.createMany({
          data: ingredients.map((i, position) => ({
            ...i,
            position,
            recipeId: saved.id,
          })),
        });
        // 원격 DB(Neon)는 트랜잭션 시작에 기본 대기 2초를 넘길 때가 있어 넉넉히 준다 (2026-12-07 시드 실패)
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
  }
}

/** 저장소에 넣는 레시피 파일(prisma/recipes.json) 한 줄. 키 없이 시드로 같은 레시피를 넣으려고 쓴다 */
export type RecipeSnapshot = Pick<
  BuiltRecipe,
  'sourceId' | 'title' | 'imageUrl' | 'steps' | 'ingredients'
>;

const MIN_RECIPES = 100;

/**
 * DB 레시피를 이 목록과 똑같이 맞춘다: 저장하고, 목록에 없는 예전 레시피는 지운다(재료는 cascade).
 * 목록이 100개 미만이면 API 이상 응답·빈 파일로 보고 아무것도 바꾸지 않는다.
 * shortcut: 장보기의 fromRecipeId는 FK가 없어 지운 레시피를 가리킬 수 있다, 장보기 API(B9) 때 null 처리
 */
export async function syncRecipes(
  prisma: PrismaClient,
  recipes: RecipeSnapshot[],
): Promise<{ removed: number }> {
  if (recipes.length < MIN_RECIPES)
    throw new Error(
      `레시피가 ${recipes.length}개뿐이라 저장을 멈춥니다 (${MIN_RECIPES}개 이상 필요)`,
    );
  await saveRecipes(prisma, recipes);
  const { count } = await prisma.recipe.deleteMany({
    where: { sourceId: { notIn: recipes.map((r) => r.sourceId) } },
  });
  return { removed: count };
}

type Change = { from: string; to: string };

/**
 * 마스터·파싱 규칙을 고친 뒤 이미 저장된 이름을 다시 맞춘다.
 * 레시피 재료는 원문(raw)에서 이름을 다시 뽑고, 사용자 재료는 별칭 표로만 바꾼다.
 * apply가 false면 바꿀 목록만 돌려준다 (먼저 눈으로 확인하려고).
 */
export async function renormalize(
  prisma: PrismaClient,
  { apply }: { apply: boolean },
): Promise<{ recipe: Change[]; user: Change[] }> {
  const aliases = await loadAliasMap(prisma);
  const recipe: Change[] = [];
  const user: Change[] = [];

  const recipeRows = await prisma.recipeIngredient.findMany({
    where: { raw: { not: null } },
    select: { id: true, name: true, raw: true },
  });
  for (const row of recipeRows) {
    const parsed = parsePiece(row.raw!);
    const to = parsed ? normalizeName(aliases, parsed.name) : row.name;
    if (to === row.name) continue;
    recipe.push({ from: row.name, to });
    if (apply)
      await prisma.recipeIngredient.update({
        where: { id: row.id },
        data: { name: to },
      });
  }

  const userRows = await prisma.ingredient.findMany({
    select: { id: true, name: true },
  });
  for (const row of userRows) {
    const to = normalizeName(aliases, row.name);
    if (to === row.name) continue;
    user.push({ from: row.name, to });
    if (apply)
      await prisma.ingredient.update({
        where: { id: row.id },
        data: { name: to },
      });
  }
  return { recipe, user };
}
