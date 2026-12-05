import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Neon: 마이그레이션은 풀러(PgBouncer)를 거치지 않는 직결 주소로 한다. 없으면(로컬·CI) DATABASE_URL
    url: process.env.DATABASE_URL_UNPOOLED || env('DATABASE_URL'),
  },
});
