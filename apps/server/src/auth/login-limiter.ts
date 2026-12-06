const MAX_FAILS = 5;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_KEYS = 10_000;

/**
 * 로그인 실패 횟수 제한 (보안 체크리스트 9). 키는 "IP|이메일":
 * 이메일만 쓰면 남이 일부러 틀려서 내 계정을 잠글 수 있다.
 * shortcut: 서버 메모리에 둔다. Render 서버가 1대라 충분하고, 여러 대로 늘리면 Redis 등으로 옮긴다
 */
export class LoginLimiter {
  private readonly fails = new Map<string, { count: number; since: number }>();

  isBlocked(key: string, now = Date.now()): boolean {
    const f = this.fails.get(key);
    if (!f) return false;
    if (now - f.since > WINDOW_MS) {
      this.fails.delete(key);
      return false;
    }
    return f.count >= MAX_FAILS;
  }

  fail(key: string, now = Date.now()): void {
    // 아무 이메일이나 넣는 공격에 메모리가 끝없이 커지지 않게, 너무 많아지면 비운다
    if (this.fails.size >= MAX_KEYS) this.fails.clear();
    const f = this.fails.get(key);
    if (!f || now - f.since > WINDOW_MS) {
      this.fails.set(key, { count: 1, since: now });
    } else {
      f.count += 1;
    }
  }

  succeed(key: string): void {
    this.fails.delete(key);
  }
}
