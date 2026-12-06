const WINDOW_MS = 10 * 60 * 1000;
const MAX_KEYS = 10_000;

/**
 * 로그인 실패 횟수 제한 (보안 체크리스트 9). 10분 안에 maxFails번 틀리면 막는다.
 * 컨트롤러는 "IP|이메일"(5번)과 "IP"(30번) 두 개를 쓴다: 이메일만 키로 쓰면 남이 일부러 틀려 내 계정을 잠글 수 있고,
 * IP 제한이 없으면 이메일을 바꿔 가며 무한히 시도할 수 있다.
 * shortcut: 서버 메모리에 둔다. Render 서버가 1대라 충분하고, 여러 대로 늘리면 Redis 등으로 옮긴다
 */
export class LoginLimiter {
  private readonly fails = new Map<string, { count: number; since: number }>();

  constructor(private readonly maxFails = 5) {}

  isBlocked(key: string, now = Date.now()): boolean {
    const f = this.fails.get(key);
    if (!f) return false;
    if (now - f.since > WINDOW_MS) {
      this.fails.delete(key);
      return false;
    }
    return f.count >= this.maxFails;
  }

  fail(key: string, now = Date.now()): void {
    const f = this.fails.get(key);
    if (f && now - f.since <= WINDOW_MS) {
      f.count += 1;
      return;
    }
    this.fails.delete(key);
    if (this.fails.size >= MAX_KEYS) this.evict(now);
    this.fails.set(key, { count: 1, since: now });
  }

  succeed(key: string): void {
    this.fails.delete(key);
  }

  /**
   * 메모리가 끝없이 커지지 않게 자리를 만든다. 전부 비우면 잠긴 키까지 풀리므로(무작위 이메일 공격으로 잠금 우회)
   * 만료된 것부터 지우고, 그래도 가득하면 잠기지 않은 오래된 것을 지운다. 잠긴 키는 지우지 않는다
   */
  private evict(now: number): void {
    for (const [k, f] of this.fails) {
      if (now - f.since > WINDOW_MS) this.fails.delete(k);
    }
    for (const [k, f] of this.fails) {
      if (this.fails.size < MAX_KEYS) return;
      if (f.count < this.maxFails) this.fails.delete(k);
    }
  }
}
