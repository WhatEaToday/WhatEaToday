import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { MutationObserver, QueryObserver } from '@tanstack/react-query';
import type { ShoppingItem } from '@whateatoday/shared';
import { createQueryClient, quantityMutation } from './queryClient.ts';

// 느린 서버(저장 40ms, 목록 15ms)와 장보기 화면을 흉내 낸다
async function setup(failOn?: number) {
  const server: ShoppingItem = { id: 's1', name: '우유', checked: false, fromRecipeId: null, quantity: 1 };
  const client = createQueryClient();
  const list = new QueryObserver<ShoppingItem[]>(client, {
    queryKey: ['shopping-items'],
    queryFn: async () => {
      await wait(15);
      return [{ ...server }];
    },
  });
  const shown: number[] = [];
  list.subscribe(({ data }) => {
    const n = data?.[0].quantity;
    if (n !== undefined && n !== shown.at(-1)) shown.push(n);
  });
  await wait(40);

  const quantity = new MutationObserver(
    client,
    quantityMutation(client, async (_id, n) => {
      await wait(40);
      if (n === failOn) throw new Error('저장 실패');
      server.quantity = n;
      return { ...server };
    }),
  );
  const press = () => void quantity.mutate({ id: 's1', quantity: shown.at(-1)! + 1 }).catch(() => {});
  const end = () => client.clear();
  return { server, client, shown, press, end };
}

test('느린 인터넷에서 + 를 5번 누르면 숫자가 되돌아가지 않고 6이 저장된다', async () => {
  const { server, shown, press, end } = await setup();
  for (let i = 0; i < 5; i++) {
    press();
    await wait(25); // 첫 저장(40ms)이 끝난 뒤에도 계속 누른다
  }
  await wait(400);
  end();
  assert.deepEqual(shown, [1, 2, 3, 4, 5, 6]);
  assert.equal(server.quantity, 6);
});

test('개수를 저장하는 동안 다른 저장이 끝나도 숫자가 되돌아가지 않는다', async () => {
  const { client, shown, press, end } = await setup();
  press();
  void new MutationObserver(client, { mutationFn: () => wait(5) }).mutate();
  await wait(200);
  end();
  assert.deepEqual(shown, [1, 2]);
});

test('마지막 개수 저장이 실패하면 서버 값으로 돌아간다', async () => {
  const { shown, press, end } = await setup(3);
  press();
  await wait(5);
  press();
  await wait(300);
  end();
  assert.deepEqual(shown, [1, 2, 3, 2]);
});
