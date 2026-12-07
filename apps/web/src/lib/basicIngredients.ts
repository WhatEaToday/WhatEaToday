import type { BasicIngredient } from '@whateatoday/shared';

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

/** 집에 늘 있다고 보는 기본 재료인지. 부족으로 세지 않고 장보기에 담지 않는다 */
export const isBasicIngredient = (name: string): boolean => Object.hasOwn(BASIC, name);
