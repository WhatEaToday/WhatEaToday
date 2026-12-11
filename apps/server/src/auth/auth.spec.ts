import { LoginLimiter, rateLimitIp } from './login-limiter.js';
import { hashPassword, verifyPassword } from './password.js';
import {
  ACCESS_TOKEN_MINUTES,
  createRefreshToken,
  hashRefreshToken,
  jwtSecret,
  REFRESH_TOKEN_DAYS,
  refreshExpiresAt,
  signToken,
  verifyToken,
} from './token.js';

const SECRET = 'x'.repeat(32);
const NOW = Date.parse('2026-12-06T00:00:00Z');

describe('token', () => {
  it('만든 토큰을 검증하면 사용자 id', () => {
    expect(verifyToken(signToken('u1', SECRET, NOW), SECRET, NOW)).toBe('u1');
  });

  it(`${ACCESS_TOKEN_MINUTES}분이 지나면 null`, () => {
    const token = signToken('u1', SECRET, NOW);
    const later = NOW + ACCESS_TOKEN_MINUTES * 60_000 + 1000;
    expect(verifyToken(token, SECRET, later)).toBeNull();
  });

  it('리프레시 토큰은 매번 다르게 생성되고, 같은 값은 같은 SHA-256 해시, 만료는 14일 뒤', () => {
    const a = createRefreshToken();
    const b = createRefreshToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(32);
    expect(hashRefreshToken(a)).toBe(hashRefreshToken(a));
    expect(hashRefreshToken(a)).not.toBe(hashRefreshToken(b));
    expect(refreshExpiresAt(NOW).getTime()).toBe(
      NOW + REFRESH_TOKEN_DAYS * 86_400_000,
    );
  });

  it('비밀키가 다르거나 payload를 바꾸면 null', () => {
    const token = signToken('u1', SECRET, NOW);
    expect(verifyToken(token, 'y'.repeat(32), NOW)).toBeNull();
    const [h, , s] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ sub: 'admin', exp: 9_999_999_999 }),
    ).toString('base64url');
    expect(verifyToken(`${h}.${forged}.${s}`, SECRET, NOW)).toBeNull();
  });

  it('alg를 none으로 바꾼 토큰, 길이가 다른 서명, 깨진 토큰은 500 대신 null', () => {
    const [h, p, s] = signToken('u1', SECRET, NOW).split('.');
    const none = Buffer.from('{"alg":"none","typ":"JWT"}').toString(
      'base64url',
    );
    expect(verifyToken(`${none}.${p}.`, SECRET, NOW)).toBeNull();
    expect(verifyToken(`${h}.${p}.${s.slice(0, 5)}`, SECRET, NOW)).toBeNull();
    expect(verifyToken('abc', SECRET, NOW)).toBeNull();
    expect(verifyToken(`${h}.@@@.${s}`, SECRET, NOW)).toBeNull();
  });

  it('운영에선 JWT_SECRET이 없거나 짧으면 시작하지 않는다', () => {
    expect(() => jwtSecret({ NODE_ENV: 'production' })).toThrow();
    expect(() =>
      jwtSecret({ NODE_ENV: 'production', JWT_SECRET: 'short' }),
    ).toThrow();
    expect(jwtSecret({ NODE_ENV: 'production', JWT_SECRET: SECRET })).toBe(
      SECRET,
    );
    expect(jwtSecret({ NODE_ENV: 'test' })).toBeTruthy();
  });
});

describe('password', () => {
  it('맞는 비밀번호만 통과하고, 같은 비밀번호도 매번 다른 해시', async () => {
    const a = await hashPassword('password123');
    const b = await hashPassword('password123');
    expect(a).not.toBe(b);
    expect(a).not.toContain('password123');
    expect(await verifyPassword('password123', a)).toBe(true);
    expect(await verifyPassword('password124', a)).toBe(false);
    expect(await verifyPassword('password123', 'broken')).toBe(false);
  });
});

describe('rateLimitIp', () => {
  it('IPv6는 /64로 묶고, IPv4를 담은 주소는 IPv4로', () => {
    expect(rateLimitIp('2001:db8:1:2:aaaa::1')).toBe('2001:db8:1:2::/64');
    expect(rateLimitIp('2001:db8:1:2:bbbb:cccc:dddd:eeee')).toBe(
      '2001:db8:1:2::/64',
    );
    expect(rateLimitIp('2001:DB8::5')).toBe('2001:db8:0:0::/64');
    expect(rateLimitIp('::ffff:1.2.3.4')).toBe('1.2.3.4');
    expect(rateLimitIp('1.2.3.4')).toBe('1.2.3.4');
    expect(rateLimitIp(undefined)).toBe('unknown');
  });
});

describe('LoginLimiter', () => {
  it('10분 안에 5번 틀리면 막고, 10분이 지나거나 성공하면 풀린다', () => {
    const limiter = new LoginLimiter();
    for (let i = 0; i < 5; i++) limiter.fail('k', NOW);
    expect(limiter.isBlocked('k', NOW)).toBe(true);
    expect(limiter.isBlocked('other', NOW)).toBe(false);
    expect(limiter.isBlocked('k', NOW + 10 * 60_000 + 1)).toBe(false);

    for (let i = 0; i < 5; i++) limiter.fail('k', NOW);
    limiter.succeed('k');
    expect(limiter.isBlocked('k', NOW)).toBe(false);
  });

  it('무작위 키 1만 개로 채워도 잠긴 키는 풀리지 않는다 (보안 검토)', () => {
    const limiter = new LoginLimiter();
    for (let i = 0; i < 5; i++) limiter.fail('victim', NOW);
    for (let i = 0; i < 10_001; i++) limiter.fail(`flood-${i}`, NOW);
    expect(limiter.isBlocked('victim', NOW)).toBe(true);
  });

  it('release는 미리 센 1번을 되돌린다 (성공한 로그인)', () => {
    const limiter = new LoginLimiter(2);
    limiter.fail('ip', NOW);
    limiter.fail('ip', NOW);
    limiter.release('ip');
    expect(limiter.isBlocked('ip', NOW)).toBe(false);
  });

  it('허용 횟수를 정할 수 있다 (IP 전체 제한용)', () => {
    const limiter = new LoginLimiter(30);
    for (let i = 0; i < 29; i++) limiter.fail('ip', NOW);
    expect(limiter.isBlocked('ip', NOW)).toBe(false);
    limiter.fail('ip', NOW);
    expect(limiter.isBlocked('ip', NOW)).toBe(true);
  });
});
