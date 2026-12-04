import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { MASTER_SEED } from '../src/ingredient-masters/master-seed-data.js';
import { seedMasters } from '../src/ingredient-masters/seed-masters.js';

// npx prisma db seed (또는 npm run db:seed)로 실행. 몇 번 돌려도 결과가 같다.
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  await seedMasters(prisma);
  console.log(`마스터 재료 ${MASTER_SEED.length}개를 맞췄습니다`);
} finally {
  // 연결을 닫지 않으면 명령이 끝나지 않고 멈춘다
  await prisma.$disconnect();
}
