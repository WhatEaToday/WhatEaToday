/**
 * 서버에 요청을 보내는 곳. "이 요청은 누구 것인가"(로그인 토큰 또는 게스트 ID)를 여기 한 군데서 정한다 (ADR-002).
 * - 로그인했으면 Authorization: Bearer <토큰>, 아니면 X-User-Id: <게스트 ID>
 */
import type { AuthResponse, AuthUser, GuestResponse, LoginInput, SignupInput } from '@whateatoday/shared';
import { forgetGuestId, getGuestId, GUEST_KEY } from './guest.ts';

const BASE_URL = import.meta.env?.VITE_API_URL ?? 'http://localhost:3000';
const TOKEN_KEY = 'whateatoday.token';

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
      // 토큰 만료(30일): 로그아웃만 한다. 게스트 ID는 지우지 않고, 이 요청을 게스트로 다시 보내지도 않는다
      if (isUnauthorized(e)) endSession(token);
      throw e;
    }
  }
  // 첫 화면에서 고르기 전에는 게스트를 만들지 않는다 (로그아웃 직후 화면이 다시 불러도 몰래 새 게스트가 생기지 않게)
  if (!hasStarted()) throw new ApiError(401, '첫 화면에서 시작해 주세요');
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

// ── 첫 화면 (게스트로 시작 / 로그인 / 회원가입) ──

const STARTED_KEY = 'whateatoday.startedAsGuest';

/** 이 기기에서 이미 시작했나: 로그인했거나, 게스트 ID가 있거나, "게스트로 시작"을 눌렀으면. 아니면 첫 화면으로 */
export const hasStarted = () =>
  [TOKEN_KEY, GUEST_KEY, STARTED_KEY].some((k) => Boolean(localStorage.getItem(k)));

/** 첫 화면의 "게스트로 시작". 게스트 ID는 첫 요청 때 받는다 (가짜 데이터 모드에서는 안 받아서 표시를 따로 둔다) */
export const startAsGuest = () => localStorage.setItem(STARTED_KEY, '1');

function startSession({ token, user }: AuthResponse): AuthUser {
  localStorage.setItem(TOKEN_KEY, token);
  // 로그인하면 "게스트로 시작" 표시를 지운다: 나중에 로그아웃하면 몰래 새 게스트가 되지 않고 첫 화면이 나오게
  localStorage.removeItem(STARTED_KEY);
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
  notify();
  // 가입한 계정에서 로그아웃했거나 토큰이 만료돼 돌아갈 게스트가 없으면 첫 화면으로
  if (!hasStarted() && typeof window !== 'undefined') window.location.replace('/welcome');
}

/** 지금 게스트에 이메일·비밀번호를 붙인다. 재료·장보기가 그대로 이어진다 */
export const signup = (input: SignupInput) => {
  startAsGuest(); // 가입은 게스트 줄에 이메일을 붙이는 방식이라, 첫 화면에서 바로 와도 게스트를 먼저 받는다
  return request<AuthResponse>('/auth/signup', send('POST', input)).then(startSession);
};

/** request()를 쓰지 않는다: 비밀번호만 틀려도 401이라, 게스트 ID가 지워지면 안 된다 */
export const login = (input: LoginInput) =>
  call<AuthResponse>('/auth/login', send('POST', input)).then(startSession);

export const logout = async () => endSession(localStorage.getItem(TOKEN_KEY));
