import { type Mutation, MutationCache, type MutationObserverOptions, QueryClient } from '@tanstack/react-query';
import type { ShoppingItem } from '@whateatoday/shared';

const QUANTITY_KEY = ['shopping-quantity'];

/**
 * 저장이 끝나면 모든 목록을 다시 불러온다.
 * 아직 저장 중인 개수가 남아 있으면 건너뛴다. 지금 불러오면 화면의 새 개수를 서버의 옛 값이 덮는다. 마지막 개수 저장이 끝날 때 한 번에 불러온다.
 * ponytail: 변경 후 전체 새로고침. 데이터가 적어서 충분하고, 느려지면 키별 invalidate로 바꾼다.
 */
function refresh(client: QueryClient, done: Mutation<unknown, unknown, unknown, unknown>) {
  const waiting = client.isMutating({ mutationKey: QUANTITY_KEY, predicate: (m) => m !== done });
  if (waiting) return;
  const refetched = client.invalidateQueries();
  // 개수 저장은 목록을 기다리지 않고 끝낸다. 기다리면 "저장 중"으로 남아서, 그동안 끝난 체크가 목록 새로 부르기를 건너뛴다
  return done.options.mutationKey === QUANTITY_KEY ? undefined : refetched;
}

export function createQueryClient() {
  const client: QueryClient = new QueryClient({
    mutationCache: new MutationCache({
      onSuccess: (_data, _input, _context, mutation) => refresh(client, mutation),
      // 개수 저장이 실패하면 서버 값으로 되돌린다
      onError: (_error, _input, _context, mutation) =>
        mutation.options.mutationKey === QUANTITY_KEY ? refresh(client, mutation) : undefined,
    }),
  });
  return client;
}

type QuantityInput = { id: string; quantity: number };

/** 개수 바꾸기. 빠르게 여러 번 눌러도 세지게 화면 값을 먼저 바꾸고, 요청은 누른 순서대로 하나씩 보낸다 */
export function quantityMutation(
  client: QueryClient,
  save: (id: string, quantity: number) => Promise<ShoppingItem>,
): MutationObserverOptions<ShoppingItem, Error, QuantityInput> {
  const queryKey = ['shopping-items'];
  return {
    mutationKey: QUANTITY_KEY,
    scope: { id: 'shopping-quantity' },
    mutationFn: ({ id, quantity }) => save(id, quantity),
    onMutate: async ({ id, quantity }) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData<ShoppingItem[]>(queryKey, (list) => list?.map((i) => (i.id === id ? { ...i, quantity } : i)));
    },
  };
}
