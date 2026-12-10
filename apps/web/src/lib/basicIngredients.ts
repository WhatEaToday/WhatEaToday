import type { BasicIngredient, Ingredient } from '@whateatoday/shared';

// 목록은 packages/shared의 BasicIngredient가 기준. 거기서 바뀌면 satisfies가 여기를 빨간 줄로 알려 준다 (서버와 같은 11가지, 된장은 B11에서 추가)
const BASIC = {
  물: true,
  소금: true,
  후추: true,
  설탕: true,
  식용유: true,
  간장: true,
  참기름: true,
  참깨: true,
  식초: true,
  고춧가루: true,
  된장: true,
} satisfies Record<BasicIngredient, true>;

/** 기본 재료인지. 새 사용자 냉장고에 처음부터 넣고, 지우면 추천에서 부족으로 센다 (#70) */
export const isBasicIngredient = (name: string): boolean => Object.hasOwn(BASIC, name);

/**
 * 처음 넣어 둔 그대로인 기본 재료(1개, 기한 없음). 냉장고 목록·개수와 홈 빈 냉장고 판단에서 뺀다 (#71 리뷰, 피그마에 없음).
 * 사용자가 직접 넣거나 고친 된장·간장(기한을 적음 등)은 보인다
 */
export const isPresetBasic = (i: Pick<Ingredient, 'name' | 'quantity' | 'unit' | 'expiryDate'>): boolean =>
  isBasicIngredient(i.name) && i.quantity === 1 && i.unit === '개' && !i.expiryDate;

export const BASIC_INGREDIENTS = Object.keys(BASIC) as BasicIngredient[];
