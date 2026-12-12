import type { Recipe } from '@whateatoday/shared';
import {
  BASIC_INGREDIENTS,
  fills,
  ownedNames,
} from '../recommendations/recommend.js';

type RecipeRow = Omit<Recipe, 'id' | 'ingredients'> & {
  id: number;
  ingredients: { name: string; amount: string }[];
};

/**
 * 상세 응답 (tasks.md B8). 기본 재료도 냉장고에 있어야 "있다" (#70·#81 기본재료 화면에서 등록), 물은 늘 있다(ownedNames).
 * fromFridge: 이 재료 자리를 채우는 내 냉장고 줄 (#84 "만들었어요"에서 다 쓴 재료 고르기). 레시피의 마늘 ← 냉장고의 다진마늘.
 * 기본 재료(소금·간장 등)는 다 써서 지우는 재료가 아니라 넣지 않는다
 */
export function toRecipeDetail(
  row: RecipeRow,
  fridge: { id: number; name: string }[],
): Recipe {
  const owned = ownedNames(fridge.map((f) => f.name));
  const usable = fridge.filter((f) => !BASIC_INGREDIENTS.has(f.name));
  return {
    id: String(row.id),
    title: row.title,
    imageUrl: row.imageUrl,
    steps: row.steps,
    ingredients: row.ingredients.map(({ name, amount }) => ({
      name,
      amount,
      have: owned.has(name),
      fromFridge: usable
        .filter((f) => fills(f.name).includes(name))
        .map((f) => ({ id: String(f.id), name: f.name })),
    })),
  };
}
