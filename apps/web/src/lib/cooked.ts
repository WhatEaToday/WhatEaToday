import type { Ingredient, RecipeIngredient } from '@whateatoday/shared';
import { isBasicItem } from './basicIngredients.ts';

/**
 * "만들었어요"(#84)에서 다 쓴 재료로 고를 수 있는 냉장고 줄.
 * 서버가 재료마다 그 자리를 채우는 냉장고 줄(fromFridge)을 준다: 다진마늘이 레시피의 마늘 자리를 채우는 것도 서버가 안다.
 * 기본재료 화면에서 넣은 줄(소금·고추장 등)은 다 써서 지우는 재료가 아니라 뺀다. 냉장고 순서대로, 한 줄은 한 번만
 */
export function usedRows(ingredients: RecipeIngredient[], fridge: Ingredient[]): Ingredient[] {
  const ids = new Set(ingredients.flatMap((i) => i.fromFridge ?? []).map((f) => f.id));
  return fridge.filter((row) => ids.has(row.id) && !isBasicItem(row));
}
