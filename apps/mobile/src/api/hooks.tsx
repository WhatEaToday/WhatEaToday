/**
 * 화면은 api를 직접 부르지 않고 이 훅을 쓴다 (TanStack Query).
 * 저장·수정·삭제가 성공하면 모든 목록을 다시 불러와서 화면이 항상 최신이다.
 */
import { MutationCache, QueryClient, QueryClientProvider, useMutation, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { IngredientInput, ShoppingItemInput } from '@whateatoday/shared';
import { api } from './client';

// ponytail: 변경 후 전체 새로고침. 데이터가 적어서 충분하고, 느려지면 키별 invalidate로 바꾼다.
const queryClient: QueryClient = new QueryClient({
  mutationCache: new MutationCache({ onSuccess: () => queryClient.invalidateQueries() }),
});

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

// 재료 (프론트 A)
export const useIngredients = () => useQuery({ queryKey: ['ingredients'], queryFn: api.getIngredients });
export const useAddIngredient = () => useMutation({ mutationFn: api.addIngredient });
export const useUpdateIngredient = () =>
  useMutation({ mutationFn: ({ id, input }: { id: string; input: Partial<IngredientInput> }) => api.updateIngredient(id, input) });
export const useDeleteIngredient = () => useMutation({ mutationFn: api.deleteIngredient });
export const useIngredientMasters = (q: string) =>
  useQuery({ queryKey: ['ingredient-masters', q], queryFn: () => api.searchIngredientMasters(q), enabled: q.trim() !== '' });

// 추천·레시피
export const useRecommendations = () => useQuery({ queryKey: ['recommendations'], queryFn: api.getRecommendations });
export const useRecipe = (id: string) => useQuery({ queryKey: ['recipes', id], queryFn: () => api.getRecipe(id) });

// 장보기
export const useShoppingItems = () => useQuery({ queryKey: ['shopping-items'], queryFn: api.getShoppingItems });
export const useAddShoppingItem = () => useMutation({ mutationFn: (input: ShoppingItemInput) => api.addShoppingItem(input) });
export const useSetShoppingItemChecked = () =>
  useMutation({ mutationFn: ({ id, checked }: { id: string; checked: boolean }) => api.setShoppingItemChecked(id, checked) });
export const useDeleteShoppingItem = () => useMutation({ mutationFn: api.deleteShoppingItem });
export const useAddMissingToShopping = () => useMutation({ mutationFn: api.addMissingToShopping });
