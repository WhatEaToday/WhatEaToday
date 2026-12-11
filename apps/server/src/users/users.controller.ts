import {
  Controller,
  HttpException,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { GuestResponse } from '@whateatoday/shared';
import type { Request } from 'express';
import { clientIp, LoginLimiter } from '../auth/login-limiter.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BASIC_INGREDIENTS } from '../recommendations/recommend.js';
import { Public } from './current-user.guard.js';

@Controller('users')
export class UsersController {
  // IP당 10분에 60번: 무한 발급으로 DB를 채우지 못하게. 시연장 와이파이(한 IP 여러 사람)도 넉넉하게
  private readonly limiter = new LoginLimiter(60);

  constructor(private readonly prisma: PrismaService) {}

  /** 웹이 처음 열릴 때 한 번 불러 게스트 ID를 받고, 브라우저에 저장해 X-User-Id로 보낸다 (B3). */
  @Public()
  @Post('guest')
  async createGuest(@Req() req: Request): Promise<GuestResponse> {
    const ip = clientIp(req);
    if (this.limiter.isBlocked(ip)) {
      throw new HttpException(
        '요청이 너무 많아요. 10분 뒤에 다시 해 주세요',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    this.limiter.fail(ip);
    const user = await this.prisma.user.create({
      data: {
        nickname: '게스트',
        // 기본 재료를 처음부터 넣어 둔다. 집에 없으면 사용자가 지운다 (#70). 된장만 냉장, 나머지는 실온
        ingredients: {
          create: [...BASIC_INGREDIENTS].map((name) => ({
            name,
            storage: name === '된장' ? 'FRIDGE' : 'ROOM',
          })),
        },
      },
      select: { id: true },
    });
    return { id: user.id };
  }
}
