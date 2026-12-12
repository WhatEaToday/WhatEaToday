import 'dotenv/config';
import { existsSync, readFileSync } from 'node:fs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { MASTER_SEED } from '../src/ingredient-masters/master-seed-data.js';
import { loadAliasMap } from '../src/ingredient-masters/alias-map.js';
import { seedMasters } from '../src/ingredient-masters/seed-masters.js';
import { homeRecipes } from '../src/recipes/home-recipes.js';
import {
  type RecipeSnapshot,
  syncRecipes,
} from '../src/recipes/import-recipes.js';
import { RECIPES_FILE } from './recipes-file.js';

// npm run db:seed로 실행. 마스터 재료와 레시피(recipes.json + 직접 쓴 집밥 레시피)를 넣는다. 몇 번 돌려도 결과가 같다.
// 식품안전나라 키가 없어도 된다: 레시피는 수집해 둔 파일에서 읽는다.
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  await seedMasters(prisma);
  console.log(`마스터 재료 ${MASTER_SEED.length}개를 맞췄습니다`);
  if (existsSync(RECIPES_FILE)) {
    const recipes = [
      ...(JSON.parse(readFileSync(RECIPES_FILE, 'utf8')) as RecipeSnapshot[]),
      ...homeRecipes(await loadAliasMap(prisma)),
    ];
    const { removed } = await syncRecipes(prisma, recipes);
    console.log(
      `레시피 ${recipes.length}개를 맞췄습니다 (예전 레시피 ${removed}개 지움)`,
    );
  }
} finally {
  // 연결을 닫지 않으면 명령이 끝나지 않고 멈춘다
  await prisma.$disconnect();
}
