import type { Request } from 'express';
import { isIP, isIPv6 } from 'node:net';

const WINDOW_MS = 10 * 60 * 1000;

/**
 * 요청한 사람의 실제 IP (횟수 제한 키).
 * Render 앞에 Cloudflare가 있어 req.ip는 요청마다 바뀌는 Cloudflare IP다(2026-12-07 실서버 확인, #44 리뷰).
 * Cloudflare가 실제 접속 IP를 넣는 CF-Connecting-IP를 쓴다. 클라이언트가 이 헤더를 직접 넣으면 Cloudflare가 403으로 막는다(2026-12-07 실서버 확인).
 * IP 모양일 때만 쓴다: 아무 긴 문자열을 넣어 기록 메모리를 키우지 못하게
 */
export function clientIp(req: Request): string {
  const cf = req.headers['cf-connecting-ip'];
  return rateLimitIp(typeof cf === 'string' && isIP(cf) ? cf : req.ip);
}

/**
 * 제한에 쓸 IP. IPv6는 한 집·한 회선이 /64를 통째로 받아 주소를 바꿔 가며 제한을 피할 수 있어서 앞 4묶음(/64)만 쓴다.
 * '::ffff:1.2.3.4'처럼 IPv4를 담은 주소는 IPv4로 본다
 */
export function rateLimitIp(ip: string | undefined): string {
  if (!ip) return 'unknown';
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (v4) return v4[1];
  if (!isIPv6(ip)) return ip;
  const [head, tail] = ip.toLowerCase().split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const groups =
    tail === undefined
      ? h
      : [...h, ...Array<string>(8 - h.length - t.length).fill('0'), ...t];
  return `${groups
    .slice(0, 4)
    .map((g) => parseInt(g, 16).toString(16))
    .join(':')}::/64`;
}
const MAX_KEYS = 10_000;

/**
 * 로그인 실패 횟수 제한 (보안 체크리스트 9). 10분 안에 maxFails번 틀리면 막는다.
 * 컨트롤러는 "IP|이메일"(5번)과 "IP"(100번) 두 개를 쓴다: 이메일만 키로 쓰면 남이 일부러 틀려 내 계정을 잠글 수 있고,
 * IP 제한이 없으면 이메일을 바꿔 가며 무한히 시도할 수 있다. IP 기준은 공용 와이파이(시연장)에서
 * 여러 사람이 같이 잠기지 않게 넉넉히 잡았다.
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

  /** 10분 안에 이 키로 한 번이라도 틀린 적이 있는지 */
  hasFailed(key: string, now = Date.now()): boolean {
    const f = this.fails.get(key);
    return !!f && f.count > 0 && now - f.since <= WINDOW_MS;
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

  /** 미리 세어 둔 1번을 되돌린다 (확인 전에 fail로 자리를 잡고, 성공하면 되돌림) */
  release(key: string): void {
    const f = this.fails.get(key);
    if (f && f.count > 0) f.count -= 1;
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
    // 그래도 가득하면(전부 잠긴 키) 가장 오래된 것을 지워 상한을 지킨다. 여기까지 오려면 IP 수천 개가 필요하다
    const oldest = this.fails.keys().next();
    if (this.fails.size >= MAX_KEYS && !oldest.done) {
      this.fails.delete(oldest.value);
    }
  }
}
