// 로그인·게스트 중 누구로 요청을 보내는지 확인한다. 실행: npm test -w apps/web
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

const GUEST = 'whateatoday.guestId';
const TOKEN = 'whateatoday.token';
const REFRESH = 'whateatoday.refreshToken';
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
const session = (id: string) => ({
  token: `t-${id}`,
  refreshToken: `r-${id}`,
  user: { id, email: 'a@b.co', nickname: 'a' },
});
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
  reply = (_, path) => {
    if (path === '/auth/login') return [200, session('u1')];
    if (path === '/auth/logout') return [204, undefined];
    return [200, []];
  };
  await login({ email: 'a@b.co', password: 'x' });
  await request('/ingredients');
  await logout();
  await request('/ingredients');
  assert.deepEqual(calls, [
    '없음 /auth/login',
    'Bearer t-u1 /ingredients',
    '없음 /auth/logout',
    'g1 /ingredients',
  ]);
  assert.equal(store.has(REFRESH), false);
  assert.equal(changes, 2);
});

test('가입은 지금 게스트로 보내고, 로그아웃하면 서버 리프레시 토큰을 지우고 새 게스트 대신 첫 화면으로 (#44, 12-09 첫 화면)', async () => {
  reply = (_, path) => (path === '/auth/logout' ? [204, undefined] : [200, path === '/auth/signup' ? session('g1') : []]);
  await signup({ email: 'a@b.co', password: 'x', nickname: 'a' });
  await logout();
  assert.equal(hasStarted(), false);
  await assert.rejects(request('/ingredients'), status(401));
  assert.deepEqual(calls, ['g1 /auth/signup', '없음 /auth/logout']);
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

test('액세스 토큰이 만료되면 리프레시 토큰으로 재발급받아 원래 요청을 다시 보낸다', async () => {
  store.set(TOKEN, 'expired');
  store.set(REFRESH, 'r1');
  reply = (who, path) => {
    if (path === '/auth/refresh') return [200, { token: 'fresh', refreshToken: 'r2' }];
    if (who === 'Bearer expired') return [401, { message: '만료' }];
    return [200, ['ok']];
  };
  const data = await request<string[]>('/ingredients');
  assert.deepEqual(data, ['ok']);
  assert.deepEqual(calls, [
    'Bearer expired /ingredients',
    '없음 /auth/refresh',
    'Bearer fresh /ingredients',
  ]);
  assert.equal(store.get(TOKEN), 'fresh');
  assert.equal(store.get(REFRESH), 'r2');
  assert.equal(changes, 0);
});

test('동시에 여러 요청이 401을 받아도 /auth/refresh는 한 번만 호출한다', async () => {
  store.set(TOKEN, 'expired');
  store.set(REFRESH, 'r1');
  reply = (who, path) => {
    if (path === '/auth/refresh') return [200, { token: 'fresh', refreshToken: 'r2' }];
    if (who === 'Bearer expired') return [401, { message: '만료' }];
    return [200, { path }];
  };
  const [a, b] = await Promise.all([request('/ingredients'), request('/shopping-items')]);
  assert.deepEqual(a, { path: '/ingredients' });
  assert.deepEqual(b, { path: '/shopping-items' });
  assert.equal(calls.filter((c) => c === '없음 /auth/refresh').length, 1);
});

test('리프레시도 401로 실패하면 토큰·리프레시 토큰을 모두 지우고 로그아웃한다', async () => {
  store.set(TOKEN, 'expired');
  store.set(REFRESH, 'r-expired');
  reply = () => [401, { message: '만료' }];
  await assert.rejects(request('/ingredients'), status(401));
  assert.equal(store.has(TOKEN), false);
  assert.equal(store.has(REFRESH), false);
  assert.equal(changes, 1);
});

// 서버 토큰처럼 가운데에 sub가 든 가짜 JWT (서명은 보지 않는다)
const jwt = (sub: string, n: number) => `h.${btoa(JSON.stringify({ sub, n }))}.s`;

test('다른 탭이 같은 사람의 새 토큰을 받아 두었으면, 재발급 없이 그 토큰으로 다시 보낸다', async () => {
  const [old, fresh] = [jwt('u1', 1), jwt('u1', 2)];
  store.set(TOKEN, old);
  store.set(REFRESH, 'r1');
  reply = (who) => {
    if (who !== `Bearer ${old}`) return [200, ['ok']];
    store.set(TOKEN, fresh); // 응답을 기다리는 사이 다른 탭이 재발급
    return [401, { message: '만료' }];
  };
  assert.deepEqual(await request('/ingredients'), ['ok']);
  assert.deepEqual(calls, [`Bearer ${old} /ingredients`, `Bearer ${fresh} /ingredients`]);
  assert.equal(changes, 0);
});

test('기다리는 사이 다른 계정으로 로그인했으면 옛 요청을 그 계정으로 다시 보내지 않고, 새 토큰도 지우지 않는다', async () => {
  const [old, other] = [jwt('u1', 1), jwt('u2', 1)];
  store.set(TOKEN, old);
  store.set(REFRESH, 'r1');
  reply = () => {
    store.set(TOKEN, other); // 로그아웃 뒤 다른 계정으로 로그인
    return [401, { message: '만료' }];
  };
  await assert.rejects(request('/ingredients'), status(401));
  assert.deepEqual(calls, [`Bearer ${old} /ingredients`]);
  assert.equal(store.get(TOKEN), other);
  assert.equal(changes, 0);
});

test('리프레시가 401이 아닌 이유(503·429·네트워크)로 실패하면 로그인을 유지한다', async () => {
  store.set(TOKEN, 'expired');
  store.set(REFRESH, 'r1');
  reply = (_, path) => (path === '/auth/refresh' ? [503, { message: '잠시 뒤 다시 시도해 주세요' }] : [401, { message: '만료' }]);
  await assert.rejects(request('/ingredients'), status(503));
  assert.equal(store.get(TOKEN), 'expired');
  assert.equal(store.get(REFRESH), 'r1');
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

test('재발급이 401이면 로그아웃하고, 돌아갈 게스트가 없으면 첫 화면으로 (#72 + 첫 화면)', async () => {
  store.clear();
  store.set(TOKEN, 'expired');
  store.set(REFRESH, 'r1');
  const went: string[] = [];
  Object.assign(globalThis, { window: { location: { replace: (to: string) => went.push(to) } } });
  reply = () => [401, { message: '만료' }];
  try {
    await assert.rejects(request('/ingredients'), status(401));
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
  }
  assert.deepEqual(calls, ['Bearer expired /ingredients', '없음 /auth/refresh']);
  assert.equal(store.get(TOKEN), undefined);
  assert.equal(store.get(REFRESH), undefined);
  assert.deepEqual(went, ['/welcome']);
});

test('첫 화면에서 바로 가입하다 실패하면(409) 게스트로 남지 않고 첫 화면 그대로', async () => {
  store.clear();
  reply = () => [409, { message: '이미 가입한 이메일이에요' }];
  await assert.rejects(signup({ email: 'a@b.co', password: 'password1', nickname: 'a' }), status(409));
  assert.equal(hasStarted(), false);
});

test('게스트로 쓰다가 가입에 실패하면 게스트는 그대로, 시작 표시도 새로 남지 않는다', async () => {
  reply = () => [409, { message: '이미 가입한 이메일이에요' }];
  await assert.rejects(signup({ email: 'a@b.co', password: 'password1', nickname: 'a' }), status(409));
  assert.equal(store.get(GUEST), 'g1');
  assert.equal(store.has('whateatoday.startedAsGuest'), false);
});

test('로그인한 채 가입에 실패해도 표시가 남지 않아, 로그아웃하면 첫 화면으로', async () => {
  store.clear();
  store.set(TOKEN, 't1');
  reply = () => [409, { message: '이미 가입한 이메일이에요' }];
  await assert.rejects(signup({ email: 'a@b.co', password: 'password1', nickname: 'a' }), status(409));
  await logout();
  assert.equal(hasStarted(), false);
});

test('만료된 토큰으로 가입하다 401이 나면 표시가 남지 않아 첫 화면으로', async () => {
  store.clear();
  store.set(TOKEN, 'old');
  reply = () => [401, { message: '만료' }];
  await assert.rejects(signup({ email: 'a@b.co', password: 'password1', nickname: 'a' }), status(401));
  assert.equal(hasStarted(), false);
});
