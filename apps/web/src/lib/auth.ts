/** 이메일 모양 검사. 화면에서는 "@와 ." 정도만 보고, 자세한 검사는 서버가 한다 */
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/**
 * 첫 화면·로그인·가입이 끝난 뒤 돌아갈 주소(location.state.from). 앱 안 주소만 받고,
 * 바깥 주소(//evil.com)나 첫 화면·로그인·가입 자신이면 홈으로 (돌고 도는 것 방지)
 */
export function returnTo(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  if (typeof from !== 'string' || !from.startsWith('/') || /^\/[/\\]/.test(from)) return '/';
  return /^\/(welcome|login|signup)(\/|\?|#|$)/i.test(from) ? '/' : from;
}
