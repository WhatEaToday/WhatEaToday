/**
 * 종류를 안 적은 이름 → 그 종류들 (2026-12-13).
 * - 검색(자동완성)에는 종류를 안 적은 이름을 띄우지 않는다: 사용자가 종류를 고르게 (치즈 → 슬라이스치즈·모짜렐라치즈)
 * - 레시피가 종류를 안 적은 줄("치즈 1장")은 그 종류 중 하나라도 냉장고에 있으면 채운다. 반대는 아니다:
 *   레시피가 "모짜렐라치즈"라고 적었으면 슬라이스치즈로 채우지 않는다
 * 종류를 더하면 master-seed-data.ts에도 표준 이름으로 넣는다 (master-seed-data.spec.ts가 검사)
 */
export const GENERIC_KINDS: ReadonlyMap<string, readonly string[]> = new Map([
  ['버섯', ['표고버섯', '새송이버섯', '느타리버섯', '팽이버섯', '양송이버섯']],
  ['치즈', ['슬라이스치즈', '모짜렐라치즈']],
  ['멸치', ['국물용멸치', '잔멸치']],
  ['떡', ['가래떡', '떡볶이떡', '떡국떡']],
  ['육수', ['닭육수', '멸치육수', '해물육수', '채수']],
]);

/** 종류 → 종류를 안 적은 이름 (잔멸치 → 멸치) */
export const GENERIC_OF: ReadonlyMap<string, string> = new Map(
  [...GENERIC_KINDS].flatMap(([generic, kinds]) =>
    kinds.map((kind) => [kind, generic] as const),
  ),
);
