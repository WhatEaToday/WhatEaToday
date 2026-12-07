import type { PrismaClient } from '../generated/prisma/client.js';

export type AliasMap = Map<string, { name: string; category: string | null }>;

/** 별칭 표 전체를 한 번에 읽는다 (별칭 → 표준 이름·분류). 레시피 수백 개를 한꺼번에 정규화할 때 쓴다 */
export async function loadAliasMap(prisma: PrismaClient): Promise<AliasMap> {
  const rows = await prisma.ingredientAlias.findMany({
    select: { alias: true, master: { select: { name: true, category: true } } },
  });
  return new Map(rows.map((r) => [r.alias, r.master]));
}

/** 표준 이름으로. 마스터에 없으면 그대로 (backend.md 재료 이름 정규화) */
export const normalizeName = (aliases: AliasMap, name: string) =>
  aliases.get(name)?.name ?? name;

/** 이름 하나만 표준 이름으로 (달걀 → 계란). 냉장고 재료·장보기를 저장할 때 쓴다 */
export async function toStandardName(
  prisma: PrismaClient,
  name: string,
): Promise<string> {
  const alias = await prisma.ingredientAlias.findUnique({
    where: { alias: name },
    select: { master: { select: { name: true } } },
  });
  return alias?.master.name ?? name;
}
