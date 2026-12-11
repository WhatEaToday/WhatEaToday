import type {
  BasicIngredient,
  Recommendation,
  RecommendResponse,
} from '@whateatoday/shared';

export interface FridgeItem {
  name: string;
  /** 'YYYY-MM-DD' */
  expiryDate: string | null;
}

export interface RecipeRow {
  id: string;
  title: string;
  imageUrl: string | null;
  ingredients: { name: string }[];
}

// 목록은 packages/shared의 BasicIngredient가 기준: 하나를 더하거나 빼면 웹(basicIngredients.ts)과 여기 모두 타입 검사가 깨져 같이 고친다
const BASIC = {
  물: true,
  소금: true,
  후추: true,
  설탕: true,
  식용유: true,
  간장: true,
  참기름: true,
  참깨: true,
  식초: true,
  고춧가루: true,
  // B11(2026-12-06): 한국 가정에 거의 늘 있어서 추가. 마늘은 사서 쓰는 채소라 넣지 않는다
  된장: true,
} satisfies Record<BasicIngredient, true>;

/** 집에 거의 늘 있는 기본 재료. 새 사용자 냉장고에 처음부터 넣고(#70), 지우면 부족으로 센다. 점수에는 넣지 않는다. 고추장·카레가루처럼 없을 수 있는 건 넣지 않는다 */
export const BASIC_INGREDIENTS: ReadonlySet<string> = new Set(
  Object.keys(BASIC),
);

// 웹 홈·냉장고의 "임박"(내일까지, #76)과 같은 기준
const EXPIRING_DAYS = 1;
const EXPIRING_BONUS = 20;

const daysBetween = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / 86_400_000;

/** 추천 규칙 (tasks.md B7). 웹 가짜 데이터의 recommend()와 같은 규칙에 기본 재료 제외만 더했다 */
export function recommend(
  fridge: FridgeItem[],
  recipes: RecipeRow[],
  today: string,
): RecommendResponse {
  const owned = new Set(fridge.map((i) => i.name));
  // 이미 지난 재료는 가산점을 주지 않는다: 상한 재료로 요리하라고 밀어주지 않게
  const expiring = new Set(
    fridge
      .filter((i) => {
        if (!i.expiryDate) return false;
        const d = daysBetween(today, i.expiryDate);
        return d >= 0 && d <= EXPIRING_DAYS;
      })
      .map((i) => i.name),
  );

  const result: RecommendResponse = { readyNow: [], almost: [] };
  for (const recipe of recipes) {
    // 같은 재료가 두 줄이어도(국물용·고명용 대파) 한 번만 센다
    const all = [...new Set(recipe.ingredients.map((i) => i.name))];
    // 점수와 "하나는 가져야 한다"는 기본 재료를 빼고 본다: 기본 재료를 다 가진 사람은 예전(늘 있다고 봄)과 같은 추천이 나오게
    const names = all.filter((n) => !BASIC_INGREDIENTS.has(n));
    if (names.length === 0) continue;
    const have = names.filter((n) => owned.has(n));
    // 기본 재료도 냉장고에서 지웠으면 부족으로 센다 (#70)
    const missing = all.filter((n) => !owned.has(n));
    // 빈 냉장고에 재료 2개짜리 요리가 "조금 부족"으로 뜨지 않게, 하나는 가져야 한다
    if (have.length === 0 || missing.length > 2) continue;
    const usesExpiringSoon = have.some((n) => expiring.has(n));
    // 지운 기본 재료도 분모에 넣는다: 소금·후추 2개 부족한 요리가 1개 부족한 요리보다 위에 뜨지 않게. 기본 재료를 다 가지면 예전 점수와 같다
    const total =
      names.length + missing.filter((n) => BASIC_INGREDIENTS.has(n)).length;
    const rec: Recommendation = {
      recipe: { id: recipe.id, title: recipe.title, imageUrl: recipe.imageUrl },
      have,
      missing,
      usesExpiringSoon,
      score:
        Math.round((have.length / total) * 100) +
        (usesExpiringSoon ? EXPIRING_BONUS : 0),
    };
    (missing.length === 0 ? result.readyNow : result.almost).push(rec);
  }
  // 동점이면 제목 순: DB가 주는 순서에 따라 매번 바뀌지 않게
  const byScore = (a: Recommendation, b: Recommendation) =>
    b.score - a.score || a.recipe.title.localeCompare(b.recipe.title, 'ko');
  result.readyNow.sort(byScore);
  result.almost.sort(byScore);
  return result;
}
