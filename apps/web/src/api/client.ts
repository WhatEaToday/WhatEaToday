/**
 * 서버 API 호출은 모두 이 파일의 함수를 거친다.
 * 응답 타입은 @whateatoday/shared에서 가져와서 서버와 모양을 맞춘다.
 * 기본은 mock.ts의 가짜 데이터. VITE_USE_MOCK=false로 적었을 때만 실제 서버를 쓴다.
 */
import type {
  AuthUser,
  Ingredient,
  IngredientInput,
  IngredientMaster,
  Recipe,
  RecommendResponse,
  ShoppingItem,
  ShoppingItemInput,
} from '@whateatoday/shared';
import { login, logout, request, send, signup } from './http';
import { mockApi } from './mock';

const serverApi = {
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
  /** 서버가 아직 받지 않는다 (#109). 응답에 quantity가 있을 때만 화면에서 부른다 */
  setShoppingItemQuantity: (id: string, quantity: number) =>
    request<ShoppingItem>(`/shopping-items/${id}`, send('PATCH', { quantity })),
  deleteShoppingItem: (id: string) => request<void>(`/shopping-items/${id}`, send('DELETE')),
  addMissingToShopping: (recipeId: string) =>
    request<ShoppingItem[]>(`/shopping-items/from-recipe/${recipeId}`, send('POST')),

  // 로그인 (B10). 토큰 저장은 http.ts가 한다
  getMe: () => request<AuthUser>('/auth/me'),
  signup,
  login,
  logout,
};

export type Api = typeof serverApi;

// 서버 API가 다 나올 때까지는 .env가 없어도 가짜 데이터로 뜨게 한다
export const api: Api = import.meta.env.VITE_USE_MOCK !== 'false' ? mockApi : serverApi;
