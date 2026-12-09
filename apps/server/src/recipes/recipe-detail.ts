import type { Recipe } from '@whateatoday/shared';
import { BASIC_INGREDIENTS } from '../recommendations/recommend.js';

type RecipeRow = Omit<Recipe, 'id' | 'ingredients'> & {
  id: number;
  ingredients: { name: string; amount: string }[];
};

/** 상세 응답 (tasks.md B8). 기본 재료는 추천과 똑같이 "있다"고 본다 */
export function toRecipeDetail(row: RecipeRow, owned: Set<string>): Recipe {
  return {
    id: String(row.id),
    title: row.title,
    imageUrl: row.imageUrl,
    steps: row.steps,
    ingredients: row.ingredients.map(({ name, amount }) => ({
      name,
      amount,
      have: owned.has(name) || BASIC_INGREDIENTS.has(name),
    })),
  };
}
