import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

/** 액세스 토큰 유효 기간 (분). 만료되면 리프레시 토큰으로 재발급한다 */
export const ACCESS_TOKEN_MINUTES = 30;
/** 리프레시 토큰 유효 기간 (일). 14일이 지나면 다시 로그인한다 */
export const REFRESH_TOKEN_DAYS = 14;

const DEV_SECRET = 'dev-only-secret-do-not-use-in-production';
// header를 고정 문자열로 두고 정확히 같은지 비교한다: alg를 none 등으로 바꾸는 공격을 막는다
const HEADER = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url');

/** 운영(NODE_ENV=production)에선 JWT_SECRET이 없으면 시작하지 않는다. 개발·테스트는 고정 값 */
export function jwtSecret(env: NodeJS.ProcessEnv = process.env): string {
  const secret = env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET 환경변수(32자 이상)가 없습니다');
  }
  return DEV_SECRET;
}

const sign = (data: string, secret: string) =>
  createHmac('sha256', secret).update(data).digest();

/** HS256 JWT. payload는 sub(사용자 id)·iat·exp만 */
export function signToken(
  userId: string,
  secret: string,
  now = Date.now(),
): string {
  const iat = Math.floor(now / 1000);
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, iat, exp: iat + ACCESS_TOKEN_MINUTES * 60 }),
  ).toString('base64url');
  const data = `${HEADER}.${payload}`;
  return `${data}.${sign(data, secret).toString('base64url')}`;
}

/** 256비트 무작위 리프레시 토큰 (원문은 클라이언트에만 주고 DB에는 해시만 저장) */
export function createRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

/** 리프레시 토큰 SHA-256 hex 해시 (DB 저장·조회용) */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** 리프레시 토큰 만료 시각 (지금으로부터 14일 뒤) */
export function refreshExpiresAt(now = Date.now()): Date {
  return new Date(now + REFRESH_TOKEN_DAYS * 86_400_000);
}

/** 맞으면 사용자 id, 형식·서명·기간 중 하나라도 틀리면 null */
export function verifyToken(
  token: string,
  secret: string,
  now = Date.now(),
): string | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== HEADER) return null;
  const [header, payload, signature] = parts;
  const expected = sign(`${header}.${payload}`, secret);
  const given = Buffer.from(signature, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }
  try {
    const { sub, exp } = JSON.parse(
      Buffer.from(payload, 'base64url').toString(),
    ) as { sub?: unknown; exp?: unknown };
    if (typeof sub !== 'string' || typeof exp !== 'number') return null;
    return exp * 1000 > now ? sub : null;
  } catch {
    return null;
  }
}
