// 게스트 ID를 한 번만 받고, 401로 지울 때 새 ID는 건드리지 않는지 확인한다. 실행: npm test -w apps/web
import assert from 'node:assert/strict';
import { test } from 'node:test';

const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
} as Storage;

const { forgetGuestId, getGuestId } = await import('./guest.ts');

test('동시에 불러도 발급은 한 번, 다음부터는 저장된 ID', async () => {
  let calls = 0;
  const issue = async () => `id-${++calls}`;
  const ids = await Promise.all([getGuestId(issue), getGuestId(issue), getGuestId(issue)]);
  assert.deepEqual(ids, ['id-1', 'id-1', 'id-1']);
  assert.equal(await getGuestId(issue), 'id-1');
  assert.equal(calls, 1);
});

test('401로 지우면 새로 받고, 옛 ID로 다시 지워도 새 ID는 남는다', async () => {
  let calls = 1;
  const issue = async () => `id-${++calls}`;
  forgetGuestId('id-1');
  assert.equal(await getGuestId(issue), 'id-2');
  forgetGuestId('id-1'); // 늦게 온 401
  assert.equal(await getGuestId(issue), 'id-2');
});
