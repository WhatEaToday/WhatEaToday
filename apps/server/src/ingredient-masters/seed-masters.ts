import type { PrismaClient } from '../generated/prisma/client.js';
import { MASTER_SEED, type MasterSeed } from './master-seed-data.js';

/**
 * 마스터 재료를 시드 목록과 똑같이 맞춘다. 몇 번을 돌려도 결과가 같다.
 * - 별칭은 목록으로 통째로 덮어쓴다: 시드에서 뺀 별칭은 사라지고, 다른 재료로 옮긴 별칭도 따라간다
 * - 별칭 겹침은 DB가 아니라 master-seed-data.spec.ts가 막는다 (backend.md)
 * - 시드에 없는 마스터 재료는 건드리지 않는다 (재료·레시피가 이름으로 참조 중일 수 있다)
 */
export async function seedMasters(
  prisma: PrismaClient,
  seed: MasterSeed[] = MASTER_SEED,
): Promise<void> {
  await prisma.$transaction(
    seed.map(({ name, category, shelfDays, aliases, typos = [] }) =>
      prisma.ingredientMaster.upsert({
        where: { name },
        update: { category, shelfDays, aliases, typos },
        create: { name, category, shelfDays, aliases, typos },
      }),
    ),
    // 한국 → Neon 원격 DB 왕복 시 93건 upsert가 기본 5초를 넘길 수 있어 넉넉히 잡는다
    { timeout: 120_000, maxWait: 10_000 },
  );
}
