/**
 * 서버 API 호출은 모두 이 파일의 함수를 거친다.
 * 응답 타입은 @whateatoday/shared에서 가져와서 서버와 모양을 맞춘다.
 * 기본은 mock.ts의 가짜 데이터. EXPO_PUBLIC_USE_MOCK=false로 적었을 때만 실제 서버를 쓴다.
 */
import type {
  Ingredient,
  IngredientInput,
  IngredientMaster,
  Recipe,
  RecommendResponse,
  ShoppingItem,
  ShoppingItemInput,
} from '@whateatoday/shared';
import { mockApi } from './mock';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
// ponytail: 임시 사용자 고정값. 서버의 임시 사용자 발급(B3)이 생기면 그 id로 바꾼다.
const USER_ID = 'demo-user';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'X-User-Id': USER_ID, ...init?.headers },
  });
  if (!res.ok) {
    // 서버 에러 응답은 { message } 형식 (tasks.md B2)
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? `API ${res.status}: ${path}`);
  }
  // DELETE처럼 본문이 없는 응답
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const send = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

const serverApi = {
  health: () => request<{ status: string }>('/health'),

  // 재료 (B4)
  getIngredients: () => request<Ingredient[]>('/ingredients'),
  addIngredient: (input: IngredientInput) => request<Ingredient>('/ingredients', send('POST', input)),
  updateIngredient: (id: string, input: Partial<IngredientInput>) =>
    request<Ingredient>(`/ingredients/${id}`, send('PATCH', input)),
  deleteIngredient: (id: string) => request<void>(`/ingredients/${id}`, send('DELETE')),

  // 재료 자동완성 (B6)
  searchIngredientMasters: (q: string) =>
    request<IngredientMaster[]>(`/ingredient-masters?q=${encodeURIComponent(q)}`),

  // 추천·레시피 (B7, B8)
  getRecommendations: () => request<RecommendResponse>('/recommendations'),
  getRecipe: (id: string) => request<Recipe>(`/recipes/${id}`),

  // 장보기 (B9)
  getShoppingItems: () => request<ShoppingItem[]>('/shopping-items'),
  addShoppingItem: (input: ShoppingItemInput) =>
    request<ShoppingItem>('/shopping-items', send('POST', input)),
  setShoppingItemChecked: (id: string, checked: boolean) =>
    request<ShoppingItem>(`/shopping-items/${id}`, send('PATCH', { checked })),
  deleteShoppingItem: (id: string) => request<void>(`/shopping-items/${id}`, send('DELETE')),
  addMissingToShopping: (recipeId: string) =>
    request<ShoppingItem[]>(`/shopping-items/from-recipe/${recipeId}`, send('POST')),
};

export type Api = typeof serverApi;

// 서버 API가 다 나올 때까지는 .env가 없어도 가짜 데이터로 뜨게 한다
export const api: Api = process.env.EXPO_PUBLIC_USE_MOCK !== 'false' ? mockApi : serverApi;
