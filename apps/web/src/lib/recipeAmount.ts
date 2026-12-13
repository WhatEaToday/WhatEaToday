import type { RecipeIngredient } from '@whateatoday/shared';

/** 레시피에 적힌 이 재료의 양. 같은 재료가 두 줄이면(국물용·고명용 대파) 둘 다 적는다. 없으면 '' */
export const amountIn = (ingredients: RecipeIngredient[], name: string): string =>
  ingredients
    .filter((i) => i.name === name)
    .map((i) => i.amount.trim())
    .filter(Boolean)
    .join(' + ');
