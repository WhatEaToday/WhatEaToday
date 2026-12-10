import type { Recipe } from '@whateatoday/shared';

type RecipeRow = Omit<Recipe, 'id' | 'ingredients'> & {
  id: number;
  ingredients: { name: string; amount: string }[];
};

/** 상세 응답 (tasks.md B8). 기본 재료도 냉장고에 있어야 "있다" (#70, 처음부터 냉장고에 들어 있다) */
export function toRecipeDetail(row: RecipeRow, owned: Set<string>): Recipe {
  return {
    id: String(row.id),
    title: row.title,
    imageUrl: row.imageUrl,
    steps: row.steps,
    ingredients: row.ingredients.map(({ name, amount }) => ({
      name,
      amount,
      have: owned.has(name),
    })),
  };
}
