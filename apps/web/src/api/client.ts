/**
 * 서버 API 호출은 모두 이 파일의 함수를 거친다.
 * 응답 타입은 @whateatoday/shared에서 가져와서 서버와 모양을 맞춘다.
 * 기본은 mock.ts의 가짜 데이터. VITE_USE_MOCK=false로 적었을 때만 실제 서버를 쓴다.
 */
import type {
  GuestResponse,
  Ingredient,
  IngredientInput,
  IngredientMaster,
  Recipe,
  RecommendResponse,
  ShoppingItem,
  ShoppingItemInput,
} from '@whateatoday/shared';
import { forgetGuestId, getGuestId } from './guest';
import { mockApi } from './mock';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function call<T>(path: string, init: RequestInit = {}, userId?: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(userId ? { 'X-User-Id': userId } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    // 서버 에러 응답은 { message } 형식 (tasks.md B2)
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(res.status, body?.message ?? `API ${res.status}: ${path}`);
  }
  // DELETE처럼 본문이 없는 응답
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const issueGuest = () => call<GuestResponse>('/users/guest', { method: 'POST' }).then((r) => r.id);

// 게스트 ID를 붙여 부른다. 서버가 모르는 ID(401)면 한 번만 새로 받아 다시 부른다.
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const userId = await getGuestId(issueGuest);
  try {
    return await call<T>(path, init, userId);
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) throw e;
    forgetGuestId(userId);
    return call<T>(path, init, await getGuestId(issueGuest));
  }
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
export const api: Api = import.meta.env.VITE_USE_MOCK !== 'false' ? mockApi : serverApi;
