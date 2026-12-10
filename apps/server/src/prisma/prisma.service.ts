import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

/** DB 접근은 모두 이 서비스를 주입받아서 한다. 예: this.prisma.ingredient.findMany() */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString: config.getOrThrow<string>('DATABASE_URL'),
        // 기본값 0은 DB가 응답 없을 때 끝없이 기다린다. 10초 넘으면 503으로 "다시 시도"를 알린다 (Neon이 깨는 데는 보통 1~2초)
        connectionTimeoutMillis: 10_000,
      }),
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
