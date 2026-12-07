import type { PrismaClient } from '../generated/prisma/client.js';
import { MASTER_SEED, type MasterSeed } from './master-seed-data.js';

/**
 * 마스터 재료를 시드 목록과 똑같이 맞춘다. 몇 번을 돌려도 결과가 같다.
 * - 표준 이름 자신도 별칭 표에 넣는다: 다른 재료의 별칭과 겹치면 DB unique가 막는다 (backend.md)
 * - 별칭이 다른 재료를 가리키고 있었으면 이 재료로 옮긴다
 * - 시드에서 뺀 별칭은 지운다. shortcut: 별칭을 화면에서 직접 추가하는 기능이 생기면 시드 것만 지우게 바꾼다
 * - 시드에 없는 마스터 재료는 건드리지 않는다 (재료·레시피가 이름으로 참조 중일 수 있다)
 */
export async function seedMasters(
  prisma: PrismaClient,
  seed: MasterSeed[] = MASTER_SEED,
): Promise<void> {
  await prisma.$transaction(
    async (tx) => {
      for (const { name, category, shelfDays, aliases } of seed) {
        const master = await tx.ingredientMaster.upsert({
          where: { name },
          update: { category, shelfDays },
          create: { name, category, shelfDays },
        });
        const all = [name, ...aliases];
        await tx.ingredientAlias.deleteMany({
          where: { masterId: master.id, alias: { notIn: all } },
        });
        for (const alias of all) {
          await tx.ingredientAlias.upsert({
            where: { alias },
            update: { masterId: master.id },
            create: { alias, masterId: master.id },
          });
        }
      }
    },
    // shortcut: 한 줄씩 DB를 오가서 느리다. 한국 → Neon은 93개(별칭 포함 약 370번 왕복)에 30초를 넘겨 2분으로 늘렸다(2026-12-07).
    // 가끔 돌리는 시드라 이걸로 충분하고, 2분도 넘기면 createMany 묶음으로 바꾼다
    { timeout: 120_000, maxWait: 10_000 },
  );
}
