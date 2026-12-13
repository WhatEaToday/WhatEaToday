/**
 * 화면은 api를 직접 부르지 않고 이 훅을 쓴다 (TanStack Query).
 * 저장·수정·삭제가 성공하면 모든 목록을 다시 불러와서 화면이 항상 최신이다.
 */
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type { IngredientInput, ShoppingItem, ShoppingItemInput } from '@whateatoday/shared';
import { api } from './client';

// 재료 (프론트 A)
export const useIngredients = () => useQuery({ queryKey: ['ingredients'], queryFn: api.getIngredients });
export const useAddIngredient = () => useMutation({ mutationFn: api.addIngredient });
export const useUpdateIngredient = () =>
  useMutation({ mutationFn: ({ id, input }: { id: string; input: Partial<IngredientInput> }) => api.updateIngredient(id, input) });
export const useDeleteIngredient = () => useMutation({ mutationFn: api.deleteIngredient });
const mastersQuery = (q: string) => ({
  queryKey: ['ingredient-masters', q],
  queryFn: () => api.searchIngredientMasters(q),
  enabled: q.trim() !== '',
  retry: 1, // 기본값(3번)이면 실패 안내가 7초 뒤에 나온다 (#39)
});
export const useIngredientMasters = (q: string) => useQuery(mastersQuery(q));
/** 여러 재료를 한꺼번에 (구매한 재료 화면) */
export const useIngredientMastersOf = (names: string[]) => useQueries({ queries: names.map(mastersQuery) });

// 추천·레시피
export const useRecommendations = () => useQuery({ queryKey: ['recommendations'], queryFn: api.getRecommendations });
export const useRecipe = (id: string) => useQuery({ queryKey: ['recipes', id], queryFn: () => api.getRecipe(id) });

// 장보기
export const useShoppingItems = () => useQuery({ queryKey: ['shopping-items'], queryFn: api.getShoppingItems });
export const useAddShoppingItem = () => useMutation({ mutationFn: (input: ShoppingItemInput) => api.addShoppingItem(input) });
export const useSetShoppingItemChecked = () =>
  useMutation({ mutationFn: ({ id, checked }: { id: string; checked: boolean }) => api.setShoppingItemChecked(id, checked) });
/** 개수 바꾸기. 빠르게 여러 번 눌러도 세지게 화면 값을 먼저 바꾸고, 요청은 누른 순서대로 하나씩 보낸다. 실패하면 서버 값으로 되돌린다 */
export const useSetShoppingItemQuantity = () => {
  const client = useQueryClient();
  const queryKey = ['shopping-items'];
  return useMutation({
    scope: { id: 'shopping-quantity' },
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) => api.setShoppingItemQuantity(id, quantity),
    onMutate: async ({ id, quantity }) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData<ShoppingItem[]>(queryKey, (list) => list?.map((i) => (i.id === id ? { ...i, quantity } : i)));
    },
    onError: () => client.invalidateQueries({ queryKey }),
  });
};
export const useDeleteShoppingItem = () => useMutation({ mutationFn: api.deleteShoppingItem });
export const useAddMissingToShopping = () => useMutation({ mutationFn: api.addMissingToShopping });

/**
 * 로그인 (A9). 토큰 저장·캐시 비우기는 안에서 하므로 화면은 부르기만 하면 된다.
 * - 로그인했는지: useMe().data?.email 이 있으면 로그인, null이면 게스트
 * - 실패 이유: error instanceof ApiError(http.ts)면 error.status(401 틀림, 409 이메일 중복, 429 잠김)와 error.message
 */
export const useMe = () => useQuery({ queryKey: ['me'], queryFn: api.getMe });
export const useSignup = () => useMutation({ mutationFn: api.signup });
export const useLogin = () => useMutation({ mutationFn: api.login });
export const useLogout = () => useMutation({ mutationFn: api.logout });
