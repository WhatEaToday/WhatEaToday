import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';

type RequestWithUser = Request & { userId?: string };

const IS_PUBLIC = 'isPublic';
/** 게스트 ID 없이 부를 수 있는 API에 붙인다 (예: /health, 게스트 발급). */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** 사용자 ID가 없으면 거절한다. undefined를 Prisma where에 넘기면 조건이 빠져 모든 사용자 데이터가 잡힌다. */
export function requireUserId(req: { userId?: string }): string {
  if (!req.userId) throw new UnauthorizedException('로그인 정보가 없습니다');
  return req.userId;
}

/** 컨트롤러에서 현재 사용자 ID를 꺼낸다: `list(@UserId() userId: string)`. @Public() 경로에서 쓰면 401 */
export const UserId = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    requireUserId(ctx.switchToHttp().getRequest<RequestWithUser>()),
);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** X-User-Id 헤더에서 UUID 하나를 꺼낸다. 없거나 형식이 틀리거나 여러 번 왔으면 null. */
export function readUserIdHeader(
  value: string | string[] | undefined,
): string | null {
  // DB의 UUID는 소문자라 대문자로 와도 같은 게스트로 찾게 한다
  return typeof value === 'string' && UUID.test(value)
    ? value.toLowerCase()
    : null;
}

/**
 * "이 요청은 누구 것인가"를 정하는 곳은 여기 하나뿐이다 (tasks.md B3).
 * 지금은 게스트(X-User-Id)만 본다. 로그인(B10)이 들어오면 토큰을 먼저 보고,
 * 비밀번호가 있는 계정은 X-User-Id로 받지 않게 이 가드에 더한다 (ADR-002, PR #11 리뷰).
 */
@Injectable()
export class CurrentUserGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest<RequestWithUser>();
    const id = readUserIdHeader(req.headers['x-user-id']);
    if (!id)
      throw new UnauthorizedException(
        'X-User-Id 헤더에 게스트 ID를 넣어 주세요',
      );

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!user)
      throw new UnauthorizedException(
        '게스트 정보가 없습니다. 게스트를 다시 발급해 주세요',
      );

    req.userId = id;
    return true;
  }
}
