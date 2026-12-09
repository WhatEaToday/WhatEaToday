import type { Prisma } from '../generated/prisma/client.js';

/** Recipe.ingredients(JSON) 한 줄. 배열 순서가 원문 순서 */
export type RecipePart = {
  /** 표준 이름 */
  name: string;
  amount: string;
  /** 공공 API 원문 조각 (예: "다진 대파 5g(1작은술)"). 손으로 넣은 레시피엔 없다 */
  raw?: string;
};

// shortcut: 검사 없이 믿는다. 이 칸은 saveRecipes·renormalize만 쓴다. 화면에서 레시피를 직접 넣게 되면 검사를 붙인다
export const toParts = (json: Prisma.JsonValue): RecipePart[] =>
  json as unknown as RecipePart[];
