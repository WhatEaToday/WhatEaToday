import type { Recipe } from '@whateatoday/shared';
import { GENERIC_OF } from '../ingredient-masters/generic.js';
import { ownedNames } from '../recommendations/recommend.js';

type RecipeRow = Omit<Recipe, 'id' | 'ingredients'> & {
  id: number;
  ingredients: { name: string; amount: string }[];
};

/**
 * 상세 응답 (tasks.md B8). 기본 재료도 냉장고에 있어야 "있다" (#70·#81 기본재료 화면에서 등록), 물은 늘 있다(ownedNames).
 * fromFridge: 이 재료 자리를 채우는 내 냉장고 줄 (#84 "만들었어요"에서 다 쓴 재료 고르기). 다진마늘과 마늘은 다른 재료라 서로 채우지 않는다.
 * 기본 재료도 그대로 준다: 기본재료 화면에서 넣은 줄인지(1개·기한 없음)는 웹이 가린다(isBasicItem). 직접 넣은 된장은 다 써서 뺄 수 있어야 한다 (2026-12-13 웹 기준 통일)
 */
export function toRecipeDetail(
  row: RecipeRow,
  fridge: { id: number; name: string }[],
): Recipe {
  const owned = ownedNames(fridge.map((f) => f.name));
  return {
    id: String(row.id),
    title: row.title,
    imageUrl: row.imageUrl,
    steps: row.steps,
    ingredients: row.ingredients.map(({ name, amount }) => ({
      name,
      amount,
      have: owned.has(name),
      fromFridge: fridge
        .filter((f) => f.name === name || GENERIC_OF.get(f.name) === name)
        .map((f) => ({ id: String(f.id), name: f.name })),
    })),
  };
}
