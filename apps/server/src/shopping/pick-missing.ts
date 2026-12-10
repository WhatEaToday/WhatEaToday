/**
 * 레시피 재료 중 장보기에 담을 이름 (tasks.md B9 "부족한 재료 한 번에 담기").
 * 같은 재료 두 줄은 한 번만, 냉장고에 있는 것·이미 장보기에 있는 것은 뺀다.
 */
export function pickMissing(
  recipeNames: string[],
  owned: Set<string>,
  onList: Set<string>,
): string[] {
  return [...new Set(recipeNames)].filter(
    (n) => !owned.has(n) && !onList.has(n),
  );
}
