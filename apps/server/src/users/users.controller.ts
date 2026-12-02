import { Controller, Post } from '@nestjs/common';
import type { GuestResponse } from '@whateatoday/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { Public } from './current-user.guard.js';

@Controller('users')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  /** 웹이 처음 열릴 때 한 번 불러 게스트 ID를 받고, 브라우저에 저장해 X-User-Id로 보낸다 (B3). */
  @Public()
  @Post('guest')
  async createGuest(): Promise<GuestResponse> {
    // shortcut: 발급 횟수 제한 없음, 로그인 잠금(B10) 때 같은 throttler로 함께 건다
    const user = await this.prisma.user.create({
      data: { nickname: '게스트' },
      select: { id: true },
    });
    return { id: user.id };
  }
}
