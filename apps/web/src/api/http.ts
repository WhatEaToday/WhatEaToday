/**
 * 서버에 요청을 보내는 곳. "이 요청은 누구 것인가"(로그인 토큰 또는 게스트 ID)를 여기 한 군데서 정한다 (ADR-002).
 * - 로그인했으면 Authorization: Bearer <토큰>, 아니면 X-User-Id: <게스트 ID>
 */
import type {
  AuthResponse,
  AuthUser,
  GuestResponse,
  LoginInput,
  RefreshResponse,
  SignupInput,
} from '@whateatoday/shared';
import { forgetGuestId, getGuestId } from './guest.ts';

const BASE_URL = import.meta.env?.VITE_API_URL ?? 'http://localhost:3000';
const TOKEN_KEY = 'whateatoday.token';
const REFRESH_KEY = 'whateatoday.refreshToken';

/** 서버가 거절한 요청. message는 화면에 그대로 보여 줘도 되는 한국어 문장이다 */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function call<T>(path: string, init: RequestInit = {}, auth: Record<string, string> = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...auth, ...init.headers },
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

const isUnauthorized = (e: unknown) => e instanceof ApiError && e.status === 401;
const issueGuest = () => call<GuestResponse>('/users/guest', { method: 'POST' }).then((r) => r.id);

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    try {
      return await call<T>(path, init, { Authorization: `Bearer ${token}` });
    } catch (e) {
      if (!isUnauthorized(e)) throw e;
      // 액세스 토큰 만료(30분): 리프레시 토큰이 있으면 1번 재발급해 원래 요청을 다시 보낸다
      let renewed: string | null;
      try {
        renewed = await refreshSession(token);
      } catch (refreshErr) {
        // 리프레시 토큰도 만료·폐기(401)일 때만 로그아웃. 서버가 잠깐 안 될 때(429·5xx·네트워크·콜드 스타트)는 로그인을 유지한다
        if (!isUnauthorized(refreshErr)) throw refreshErr;
        endSession(token);
        throw e;
      }
      if (!renewed) {
        endSession(token);
        throw e;
      }
      try {
        return await call<T>(path, init, { Authorization: `Bearer ${renewed}` });
      } catch (retryErr) {
        if (isUnauthorized(retryErr)) endSession(renewed);
        throw retryErr;
      }
    }
  }
  // 게스트. 서버가 모르는 ID(401)면 한 번만 새로 받아 다시 부른다
  const guestId = await getGuestId(issueGuest);
  try {
    return await call<T>(path, init, { 'X-User-Id': guestId });
  } catch (e) {
    if (!isUnauthorized(e)) throw e;
    forgetGuestId(guestId);
    return call<T>(path, init, { 'X-User-Id': await getGuestId(issueGuest) });
  }
}

export const send = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

// ── 로그인 ──

let notify = () => {};
/** 로그인·로그아웃·토큰 만료로 사용자가 바뀔 때 부를 함수 (QueryProvider가 캐시를 비운다) */
export function onSessionChange(fn: () => void): void {
  notify = fn;
}

let refreshing: { forToken: string; promise: Promise<string | null> } | null = null;

/** 탭끼리 /auth/refresh를 한 번에 하나만 (Rotation이라 같은 리프레시 토큰을 두 탭이 쓰면 늦은 쪽이 401). 잠금이 없는 환경(테스트)이면 바로 */
const acrossTabs = <T,>(fn: () => Promise<T>): Promise<T> =>
  globalThis.navigator?.locks ? navigator.locks.request('whateatoday.refresh', fn) : fn();

/** 토큰의 사용자 id(sub). 서명 검사는 서버가 하고, 여기서는 "같은 사람의 토큰인가"만 본다 */
const userOf = (token: string | null): string | null => {
  try {
    const part = token?.split('.')[1];
    return part ? (JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))).sub ?? null) : null;
  } catch {
    return null;
  }
};

/** 다른 탭이 이미 받은 새 토큰은 같은 사람 것일 때만 쓴다: 로그아웃 뒤 다른 계정으로 로그인했으면 옛 요청을 그 계정으로 다시 보내지 않는다 */
const sameUserToken = (failedToken: string): string | null => {
  const current = localStorage.getItem(TOKEN_KEY);
  const who = userOf(current);
  return who !== null && who === userOf(failedToken) ? current : null;
};

/**
 * 만료된 액세스 토큰을 리프레시 토큰으로 교체한다.
 * 동시에 여러 요청이 401을 받아도 /auth/refresh는 한 번만 호출한다 (Rotation 충돌 방지).
 */
function refreshSession(failedToken: string): Promise<string | null> {
  if (refreshing?.forToken === failedToken) return refreshing.promise;

  const promise = acrossTabs(async () => {
    // 기다리는 사이 다른 탭이 이미 새 토큰을 받았으면 그걸 쓴다 (로그아웃·다른 계정이면 null)
    if (localStorage.getItem(TOKEN_KEY) !== failedToken) return sameUserToken(failedToken);
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (!refreshToken) return null;
    // 실패하면 그대로 던진다: 401이면 로그아웃, 그 밖(429·5xx·네트워크)은 로그인을 유지하도록 request()가 가른다
    const next = await call<RefreshResponse>('/auth/refresh', send('POST', { refreshToken }));
    // 응답을 기다리는 사이 로그아웃·다시 로그인했으면 덮어쓰지 않는다
    if (localStorage.getItem(TOKEN_KEY) !== failedToken) return sameUserToken(failedToken);
    localStorage.setItem(TOKEN_KEY, next.token);
    localStorage.setItem(REFRESH_KEY, next.refreshToken);
    return next.token;
  }).finally(() => {
      if (refreshing?.forToken === failedToken) refreshing = null;
    });

  refreshing = { forToken: failedToken, promise };
  return promise;
}

function startSession({ token, refreshToken, user }: AuthResponse): AuthUser {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(REFRESH_KEY, refreshToken);
  // 방금 가입했으면 저장된 게스트 ID가 이제 가입한 계정이라, 로그아웃 뒤에 쓰면 401이다 (#44).
  // 다른 계정으로 로그인한 경우에는 id가 달라서 게스트 ID가 남고, 로그아웃하면 게스트 데이터가 다시 보인다
  forgetGuestId(user.id);
  notify();
  return user;
}

/** 저장된 토큰이 이 토큰일 때만 지운다. 늦게 온 401이 새로 로그인한 토큰을 지우지 않게 */
function endSession(token: string | null): void {
  if (!token || localStorage.getItem(TOKEN_KEY) !== token) return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  notify();
}

/** 지금 게스트에 이메일·비밀번호를 붙인다. 재료·장보기가 그대로 이어진다 */
export const signup = (input: SignupInput) =>
  request<AuthResponse>('/auth/signup', send('POST', input)).then(startSession);

/** request()를 쓰지 않는다: 비밀번호만 틀려도 401이라, 게스트 ID가 지워지면 안 된다 */
export const login = (input: LoginInput) =>
  call<AuthResponse>('/auth/login', send('POST', input)).then(startSession);

export const logout = async () => {
  const token = localStorage.getItem(TOKEN_KEY);
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  endSession(token);
  if (refreshToken) {
    await call<void>('/auth/logout', send('POST', { refreshToken })).catch(() => undefined);
  }
};
