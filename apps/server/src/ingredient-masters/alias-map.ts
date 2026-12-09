import type { PrismaClient } from '../generated/prisma/client.js';

export type AliasMap = Map<string, { name: string; category: string | null }>;

/** 마스터 전체를 한 번에 읽어 (표준 이름·별칭·오타 → 표준 이름·분류)로. 레시피 수백 개를 한꺼번에 정규화할 때 쓴다 */
export async function loadAliasMap(prisma: PrismaClient): Promise<AliasMap> {
  const rows = await prisma.ingredientMaster.findMany({
    select: { name: true, category: true, aliases: true, typos: true },
  });
  return new Map(
    rows.flatMap(({ name, category, aliases, typos }) =>
      [name, ...aliases, ...typos].map((n) => [n, { name, category }] as const),
    ),
  );
}

/** 표준 이름으로. 마스터에 없으면 그대로 (backend.md 재료 이름 정규화) */
export const normalizeName = (aliases: AliasMap, name: string) =>
  aliases.get(name)?.name ?? name;

/** 이름 하나만 표준 이름으로 (달걀 → 계란). 냉장고 재료·장보기를 저장할 때 쓴다 */
export async function toStandardName(
  prisma: PrismaClient,
  name: string,
): Promise<string> {
  const master = await prisma.ingredientMaster.findFirst({
    where: { OR: [{ aliases: { has: name } }, { typos: { has: name } }] },
    select: { name: true },
  });
  return master?.name ?? name;
}
