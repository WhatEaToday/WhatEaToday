import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { renormalize } from '../src/recipes/import-recipes.js';

// 마스터 재료나 파싱 규칙을 고친 뒤 이미 저장된 재료 이름을 다시 맞춘다.
// 기본은 바꿀 목록만 보여 준다. 확인 뒤 실제로 바꾸려면: npm run recipes:renormalize -- --apply
const apply = process.argv.includes('--apply');
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  const { recipe, user, shopping } = await renormalize(prisma, { apply });
  const show = (c: { from: string; to: string }[]) =>
    [...new Set(c.map((x) => `${x.from} → ${x.to}`))].join(', ') || '없음';
  console.log(`레시피 재료 ${recipe.length}줄: ${show(recipe)}`);
  console.log(`사용자 재료 ${user.length}줄: ${show(user)}`);
  console.log(`장보기 ${shopping.length}줄: ${show(shopping)}`);
  console.log(
    apply ? '바꿨습니다' : '미리보기입니다. 바꾸려면 -- --apply를 붙이세요',
  );
} finally {
  await prisma.$disconnect();
}
