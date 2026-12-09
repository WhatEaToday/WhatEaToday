// 로그인·게스트 중 누구로 요청을 보내는지 확인한다. 실행: npm test -w apps/web
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

const GUEST = 'whateatoday.guestId';
const TOKEN = 'whateatoday.token';
const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
} as Storage;

// 가짜 서버: '누구/경로'를 기록하고 reply가 정한 응답을 준다
let calls: string[] = [];
let reply: (who: string, path: string) => [number, unknown];
globalThis.fetch = (async (url: string, init: RequestInit) => {
  const h = init.headers as Record<string, string>;
  const who = h.Authorization ?? h['X-User-Id'] ?? '없음';
  const path = new URL(url).pathname;
  calls.push(`${who} ${path}`);
  const [status, body] = path === '/users/guest' ? [201, { id: 'new-guest' }] : reply(who, path);
  return new Response(JSON.stringify(body), { status });
}) as typeof fetch;

const { ApiError, hasStarted, login, logout, onSessionChange, request, signup, startAsGuest } = await import('./http.ts');

let changes = 0;
onSessionChange(() => changes++);
const session = (id: string) => ({ token: `t-${id}`, user: { id, email: 'a@b.co', nickname: 'a' } });
const status = (n: number) => (e: unknown) => e instanceof ApiError && e.status === n;

beforeEach(() => {
  store.clear();
  store.set(GUEST, 'g1');
  calls = [];
  changes = 0;
});

test('토큰이 없으면 게스트 ID, 있으면 토큰만 보낸다', async () => {
  reply = () => [200, []];
  await request('/ingredients');
  store.set(TOKEN, 't1');
  await request('/ingredients');
  assert.deepEqual(calls, ['g1 /ingredients', 'Bearer t1 /ingredients']);
});

test('비밀번호가 틀려도(401) 게스트 ID가 남고 게스트를 새로 받지 않는다', async () => {
  reply = () => [401, { message: '이메일 또는 비밀번호가 맞지 않아요' }];
  await assert.rejects(login({ email: 'a@b.co', password: 'x' }), status(401));
  assert.deepEqual(calls, ['없음 /auth/login']);
  assert.equal(store.get(GUEST), 'g1');
  assert.equal(changes, 0);
});

test('다른 계정으로 로그인했다 로그아웃하면 원래 게스트로 돌아온다', async () => {
  reply = (_, path) => [200, path === '/auth/login' ? session('u1') : []];
  await login({ email: 'a@b.co', password: 'x' });
  await request('/ingredients');
  await logout();
  await request('/ingredients');
  assert.deepEqual(calls, ['없음 /auth/login', 'Bearer t-u1 /ingredients', 'g1 /ingredients']);
  assert.equal(changes, 2);
});

test('가입은 지금 게스트로 보내고, 로그아웃하면 새 게스트 대신 첫 화면으로 (#44, 12-09 첫 화면)', async () => {
  reply = (_, path) => [200, path === '/auth/signup' ? session('g1') : []];
  await signup({ email: 'a@b.co', password: 'x', nickname: 'a' });
  await logout();
  assert.equal(hasStarted(), false);
  await assert.rejects(request('/ingredients'), status(401));
  assert.deepEqual(calls, ['g1 /auth/signup']);
});

test('토큰이 만료되면 로그아웃만 하고, 게스트 ID는 두고 게스트로 다시 보내지 않는다', async () => {
  store.set(TOKEN, 'old');
  reply = () => [401, { message: '만료' }];
  await assert.rejects(request('/ingredients'), status(401));
  assert.deepEqual(calls, ['Bearer old /ingredients']);
  assert.equal(store.has(TOKEN), false);
  assert.equal(store.get(GUEST), 'g1');
  assert.equal(changes, 1);
});

test('늦게 온 옛 토큰의 401은 새로 로그인한 토큰을 지우지 않는다', async () => {
  store.set(TOKEN, 'old');
  reply = () => {
    store.set(TOKEN, 'new'); // 응답을 기다리는 사이 다시 로그인
    return [401, { message: '만료' }];
  };
  await assert.rejects(request('/ingredients'), status(401));
  assert.equal(store.get(TOKEN), 'new');
  assert.equal(changes, 0);
});

test('첫 화면: 아무 기록이 없으면 시작 전, "게스트로 시작"·게스트 ID·로그인 중 하나라도 있으면 시작함', () => {
  store.clear();
  assert.equal(hasStarted(), false);
  startAsGuest();
  assert.equal(hasStarted(), true);
  store.clear();
  store.set(GUEST, 'g1');
  assert.equal(hasStarted(), true);
  store.clear();
  store.set(TOKEN, 't');
  assert.equal(hasStarted(), true);
});

test('게스트로 시작했다가 가입하고 로그아웃하면 첫 화면으로 (몰래 새 게스트가 되지 않게)', async () => {
  store.clear();
  startAsGuest();
  store.set(GUEST, 'g1');
  reply = () => [200, session('g1')];
  await signup({ email: 'a@b.co', password: 'password1', nickname: 'a' });
  await logout();
  assert.equal(hasStarted(), false);
});

test('첫 화면에서 고르기 전에는 게스트를 발급하지 않는다 (로그아웃 직후 화면이 다시 불러도)', async () => {
  store.clear();
  reply = () => [200, []];
  await assert.rejects(request('/ingredients'), status(401));
  assert.deepEqual(calls, []);
});

test('첫 화면에서 바로 회원가입해도 게스트를 먼저 받아 그 줄에 가입한다', async () => {
  store.clear();
  reply = () => [200, session('new-guest')];
  await signup({ email: 'a@b.co', password: 'password1', nickname: 'a' });
  assert.deepEqual(calls, ['없음 /users/guest', 'new-guest /auth/signup']);
  assert.equal(hasStarted(), true);
});
