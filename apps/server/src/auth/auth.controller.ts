import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  AuthResponse,
  AuthUser,
  RefreshResponse,
} from '@whateatoday/shared';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
import { Public, UserId } from '../users/current-user.guard.js';
import { clientIp, LoginLimiter } from './login-limiter.js';
import { hashPassword, verifyPassword } from './password.js';
import {
  createRefreshToken,
  hashRefreshToken,
  jwtSecret,
  refreshExpiresAt,
  signToken,
} from './token.js';

// 응답에 passwordHash가 섞이지 않게 칸을 직접 고른다
const PUBLIC_USER = { id: true, email: true, nickname: true } as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const bad = (message: string): never => {
  throw new BadRequestException(message);
};
const field = (body: unknown, key: string): unknown =>
  typeof body === 'object' && body !== null
    ? (body as Record<string, unknown>)[key]
    : undefined;

// 휴대폰 키보드가 첫 글자를 대문자로 바꿔도 같은 계정이 되게 소문자로
const parseEmail = (body: unknown) => {
  const v = field(body, 'email');
  const email = typeof v === 'string' ? v.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL.test(email))
    bad('이메일 형식이 맞지 않아요');
  return email;
};
const parsePassword = (body: unknown) => {
  const v = field(body, 'password');
  if (typeof v !== 'string' || v.length < 8 || v.length > 72)
    bad('비밀번호는 8~72자로 적어 주세요');
  return v as string;
};

/** 선택 로그인 (tasks.md B10, ADR-002). 액세스 30분 + 리프레시 14일(Rotation) */
@Controller('auth')
export class AuthController {
  private readonly secret = jwtSecret();
  private readonly limiter = new LoginLimiter(5);
  private readonly ipLimiter = new LoginLimiter(100);
  // IP와 상관없이 이메일 하나당 상한: IP를 속이는 길이 생겨도 비밀번호 맞히기가 여기서 막힌다.
  // 단 이미 틀린 IP에만 건다(아래 login): 남이 일부러 틀려 내 계정을 잠그지 못하게
  private readonly emailLimiter = new LoginLimiter(20);
  // 가입은 성공·실패와 상관없이 IP당 10분에 20번: 매번 scrypt를 돌려 CPU를 쓰게 하거나 409로 가입된 이메일을 훑지 못하게
  private readonly signupLimiter = new LoginLimiter(20);
  // 리프레시 실패 제한: IP당 10분에 60번 (무작위 대입·DB 부하 방지, 성공하면 되돌림)
  private readonly refreshLimiter = new LoginLimiter(60);
  private readonly logoutLimiter = new LoginLimiter(60);
  // 없는 이메일일 때도 같은 scrypt 계산을 해서, 응답 시간으로 가입 여부를 알 수 없게 한다
  private readonly dummyHash = hashPassword('dummy-password-for-timing');

  constructor(private readonly prisma: PrismaService) {}

  private async respond(user: AuthUser): Promise<AuthResponse> {
    const refreshToken = createRefreshToken();
    // 14일 지난 이 사용자의 토큰도 같이 지운다: refresh 없이 로그인만 반복하는 기기의 만료 줄이 쌓이지 않게
    await this.prisma.$transaction([
      this.prisma.refreshToken.deleteMany({
        where: { userId: user.id, expiresAt: { lte: new Date() } },
      }),
      this.prisma.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: hashRefreshToken(refreshToken),
          expiresAt: refreshExpiresAt(),
        },
      }),
    ]);
    return { token: signToken(user.id, this.secret), refreshToken, user };
  }

  /** 지금 게스트에 이메일·비밀번호를 붙인다: 새 사용자를 만들지 않아 재료·장보기가 그대로 이어진다 */
  @Post('signup')
  async signup(
    @UserId() userId: string,
    @Req() req: Request,
    @Body() body: unknown,
  ): Promise<AuthResponse> {
    const ip = clientIp(req);
    if (this.signupLimiter.isBlocked(ip)) {
      throw new HttpException(
        '가입 시도가 너무 많아요. 10분 뒤에 다시 해 주세요',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    this.signupLimiter.fail(ip);

    const email = parseEmail(body);
    const password = parsePassword(body);
    const n = field(body, 'nickname');
    const nickname = typeof n === 'string' ? n.trim() : '';
    if (nickname.length === 0 || nickname.length > 20)
      bad('닉네임은 1~20자로 적어 주세요');

    // 무거운 scrypt 전에 먼저 거른다: 가입한 토큰으로 계속 보내 CPU만 쓰게 하지 못하게
    const me = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (me?.passwordHash) throw new ConflictException('이미 가입한 계정이에요');

    const passwordHash = await hashPassword(password);
    try {
      // passwordHash: null 조건: 가입 버튼을 두 번 눌러도 한 번만 바뀐다
      const { count } = await this.prisma.user.updateMany({
        where: { id: userId, passwordHash: null },
        data: { email, passwordHash, nickname },
      });
      if (count === 0) throw new ConflictException('이미 가입한 계정이에요');
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002')
        throw new ConflictException('이미 가입된 이메일이에요');
      throw e;
    }
    return this.respond({ id: userId, email, nickname });
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Req() req: Request,
    @Body() body: unknown,
  ): Promise<AuthResponse> {
    const email = parseEmail(body);
    const p = field(body, 'password');
    const password = typeof p === 'string' && p.length <= 72 ? p : '';
    const ip = clientIp(req);
    const key = `${ip}|${email}`;
    if (
      this.limiter.isBlocked(key) ||
      this.ipLimiter.isBlocked(ip) ||
      // 이메일 상한은 이 IP에서 이 이메일로 이미 틀린 적이 있을 때만 건다: 남이 다른 곳에서 20번 틀려도
      // 처음 오는 본인(새 IP)은 맞는 비밀번호로 들어온다. 공격자는 20번 뒤엔 새 IP마다 1번밖에 못 한다
      (this.emailLimiter.isBlocked(email) && this.limiter.hasFailed(key))
    ) {
      throw new HttpException(
        '로그인 시도가 너무 많아요. 10분 뒤에 다시 해 주세요',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    // 확인(비동기) 전에 실패로 먼저 센다: 동시에 여러 번 보내 검사 사이를 빠져나가지 못하게. 성공하면 되돌린다
    this.limiter.fail(key);
    this.ipLimiter.fail(ip);
    this.emailLimiter.fail(email);

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { ...PUBLIC_USER, passwordHash: true },
    });
    const checked = await verifyPassword(
      password,
      user?.passwordHash ?? (await this.dummyHash),
    );
    if (!user?.passwordHash || !checked) {
      // 이메일이 없는지 비밀번호가 틀렸는지 알려 주지 않는다 (가입 여부 노출 방지)
      throw new UnauthorizedException('이메일 또는 비밀번호가 맞지 않아요');
    }
    this.limiter.succeed(key);
    this.ipLimiter.release(ip);
    this.emailLimiter.release(email);
    return this.respond({
      id: user.id,
      email: user.email,
      nickname: user.nickname,
    });
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Body() body: unknown,
  ): Promise<RefreshResponse> {
    const ip = clientIp(req);
    if (this.refreshLimiter.isBlocked(ip)) {
      throw new HttpException(
        '요청이 너무 많아요. 10분 뒤에 다시 해 주세요',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    this.refreshLimiter.fail(ip);

    const raw = field(body, 'refreshToken');
    if (typeof raw !== 'string' || raw.length < 16 || raw.length > 200) {
      throw new UnauthorizedException(
        '로그인이 만료됐어요. 다시 로그인해 주세요',
      );
    }

    const tokenHash = hashRefreshToken(raw);
    const now = new Date();
    const rotated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.refreshToken.findUnique({
        where: { tokenHash },
        select: { id: true, userId: true, expiresAt: true },
      });
      if (!row) return null;
      // 원자적 소비: 동시에 같은 리프레시 토큰으로 2번 요청이 와도 1건만 성공한다
      const { count } = await tx.refreshToken.deleteMany({
        where: { id: row.id },
      });
      if (count === 0 || row.expiresAt <= now) return null;

      await tx.refreshToken.deleteMany({
        where: { userId: row.userId, expiresAt: { lte: now } },
      });
      const nextRefreshToken = createRefreshToken();
      await tx.refreshToken.create({
        data: {
          userId: row.userId,
          tokenHash: hashRefreshToken(nextRefreshToken),
          expiresAt: refreshExpiresAt(now.getTime()),
        },
      });
      return {
        token: signToken(row.userId, this.secret, now.getTime()),
        refreshToken: nextRefreshToken,
      };
    });

    if (!rotated) {
      throw new UnauthorizedException(
        '로그인이 만료됐어요. 다시 로그인해 주세요',
      );
    }
    this.refreshLimiter.release(ip);
    return rotated;
  }

  /** 로그아웃: 전달된 리프레시 토큰을 DB에서 지운다 (액세스 토큰이 이미 만료됐어도 호출 가능) */
  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Body() body: unknown, @Req() req: Request): Promise<void> {
    // 진짜 토큰은 IP 제한과 상관없이 항상 지운다: 같은 와이파이의 누가 한도를 채워도 로그아웃이 막혀
    // 웹(토큰을 먼저 지움)만 로그아웃되고 서버 토큰이 14일 살아 있지 않게. 지우기는 해시 색인 한 번이라 가볍다
    const raw = field(body, 'refreshToken');
    const { count } =
      typeof raw === 'string' && raw.length >= 16 && raw.length <= 200
        ? await this.prisma.refreshToken.deleteMany({
            where: { tokenHash: hashRefreshToken(raw) },
          })
        : { count: 0 };
    if (count > 0) return;
    // 맞지 않는 토큰만 IP당 10분 60번까지 받고, 넘으면 429 (아무 문자열로 계속 두드리는 것)
    const ip = clientIp(req);
    if (this.logoutLimiter.isBlocked(ip)) {
      throw new HttpException(
        '요청이 너무 많아요. 10분 뒤에 다시 해 주세요',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    this.logoutLimiter.fail(ip);
  }

  @Get('me')
  async me(@UserId() userId: string): Promise<AuthUser> {
    // 가드를 지난 뒤 사용자가 없어졌으면(지운 계정) 500이 아니라 다시 로그인하라고 알린다
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: PUBLIC_USER,
    });
    if (!user) throw new UnauthorizedException('다시 로그인해 주세요');
    return user;
  }
}
