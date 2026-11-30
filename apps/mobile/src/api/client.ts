/**
 * 서버 API 호출은 모두 이 파일의 함수를 거친다.
 * 응답 타입은 @whateatoday/shared에서 가져와서 서버와 모양을 맞춘다.
 */
import type { Ingredient, IngredientInput, RecommendResponse, ShoppingItem } from '@whateatoday/shared';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${path}`);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => request<{ status: string }>('/health'),

  // 아래는 서버에 API가 생기면 연결한다. 경로는 docs/roles.md의 API 목록을 따른다.
  getIngredients: () => request<Ingredient[]>('/ingredients'),
  addIngredient: (input: IngredientInput) =>
    request<Ingredient>('/ingredients', { method: 'POST', body: JSON.stringify(input) }),
  getRecommendations: () => request<RecommendResponse>('/recommendations'),
  getShoppingList: () => request<ShoppingItem[]>('/shopping-items'),
};
