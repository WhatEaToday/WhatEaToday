import type { BasicIngredient, Ingredient } from '@whateatoday/shared';

// 공용 타입에 있는 기본 재료 11가지. packages/shared의 BasicIngredient가 기준이라, 거기서 바뀌면 satisfies가 여기를 빨간 줄로 알려 준다
const SERVER_BASIC = {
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

/**
 * 내 냉장고 > 기본재료 화면에서 고를 수 있는 양념 (12-11 정현 결정: 사용자가 직접 등록).
 * 물은 늘 있다고 보고 목록에 두지 않는다.
 * 서버 추천(BASIC_INGREDIENTS)도 같은 목록이다 (#105). 서버 테스트(recommend.spec.ts)가 이 파일을 읽어 비교하니, 바꾸면 서버도 같이 고친다.
 * ponytail: 고추장부터 뒤는 공용 타입에 없다. 서버와 같이 고칠 때 타입으로 합친다
 */
export const BASIC_CHOICES: readonly string[] = [
  ...Object.keys(SERVER_BASIC).filter((n) => n !== '물'),
  '고추장',
  '다진마늘', // #83부터 마늘과 다른 재료(양념)로 저장된다
  '굴소스',
  // 서버 재료 사전의 표준 이름으로 적는다: 올리고당처럼 별칭(aliases)이면 저장할 때 물엿으로 바뀌어 기본재료로 안 잡힌다 (#81 리뷰)
  '물엿',
  '맛술',
  '케첩',
  '마요네즈',
  '들기름',
  '액젓',
];
const BASIC_SET = new Set(['물', ...BASIC_CHOICES]);

/** 기본재료 이름인지 (소금·고추장 등) */
export const isBasicIngredient = (name: string): boolean => BASIC_SET.has(name);

/**
 * 기본재료 화면에서 넣은 줄(1개, 기한 없음). 냉장고 목록·개수, 홈 빈 냉장고 판단, 가입 때 옮기는 수에서 뺀다.
 * 사용자가 재료처럼 직접 넣은 된장·간장(기한을 적음 등)은 일반 재료로 보인다
 */
export const isBasicItem = (i: Pick<Ingredient, 'name' | 'quantity' | 'unit' | 'expiryDate'>): boolean =>
  isBasicIngredient(i.name) && i.quantity === 1 && i.unit === '개' && !i.expiryDate;

/** 기본재료 화면에서 넣을 때 쓰는 값 */
export const basicInput = (name: string) => ({ name, quantity: 1, unit: '개', storage: 'ROOM' as const, expiryDate: null });
