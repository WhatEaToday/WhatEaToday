/**
 * 종류를 안 적은 이름 → 그 종류들 (#114). 서버 apps/server/src/ingredient-masters/generic.ts와 같아야 한다 (ingredientKinds.test.ts가 검사).
 * 서버는 냉장고의 종류(슬라이스치즈)로 레시피의 "치즈"를 채우고, 자동완성에는 종류만 보여 준다
 */
export const INGREDIENT_KINDS: ReadonlyMap<string, readonly string[]> = new Map([
  ['버섯', ['표고버섯', '새송이버섯', '느타리버섯', '팽이버섯', '양송이버섯']],
  ['치즈', ['슬라이스치즈', '모짜렐라치즈']],
  ['멸치', ['국물용멸치', '잔멸치']],
  ['떡', ['가래떡', '떡볶이떡', '떡국떡']],
  ['육수', ['닭육수', '멸치육수', '해물육수', '채수']],
]);

const GENERIC_OF = new Map([...INGREDIENT_KINDS].flatMap(([generic, kinds]) => kinds.map((k) => [k, generic] as const)));

/** 자기 이름과, 있으면 종류를 안 적은 이름: 팽이버섯 → [팽이버섯, 버섯], 계란 → [계란] */
export const namesOf = (name: string): string[] => {
  const generic = GENERIC_OF.get(name);
  return generic ? [name, generic] : [name];
};
