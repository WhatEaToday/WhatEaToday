import type {
  BasicIngredient,
  Recommendation,
  RecommendResponse,
  StorageType,
} from '@whateatoday/shared';
import { GENERIC_OF } from '../ingredient-masters/generic.js';

export interface FridgeItem {
  name: string;
  /** 'YYYY-MM-DD' */
  expiryDate: string | null;
  /** 없으면 냉장으로 본다 */
  storage?: StorageType;
  /** 냉장고에 넣은 날 'YYYY-MM-DD' (한국 날짜). 유통기한이 없을 때 보통 보관 일수로 급함을 어림한다 */
  addedOn?: string;
}

export interface RecipeRow {
  id: string;
  title: string;
  imageUrl: string | null;
  ingredients: { name: string }[];
}

/** 재료 사전(IngredientMaster)에서 쓰는 칸 */
export interface MasterInfo {
  category: string | null;
  /** 냉장 기준 보통 보관 일수 */
  shelfDays: number | null;
}

// 목록은 packages/shared의 BasicIngredient가 기준: 하나를 더하거나 빼면 웹(basicIngredients.ts)과 여기 모두 타입 검사가 깨져 같이 고친다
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
  // B11(2026-12-06): 한국 가정에 거의 늘 있어서 추가. 마늘은 사서 쓰는 채소라 넣지 않는다
  된장: true,
} satisfies Record<BasicIngredient, true>;

/**
 * 웹 기본재료 화면에만 있던 양념 (apps/web/src/lib/basicIngredients.ts BASIC_CHOICES의 고추장부터).
 * 2026-12-13 웹 화면 기준으로 서버도 기본재료로 본다. recommend.spec.ts가 웹 목록과 같은지 검사한다
 * shortcut: packages/shared BasicIngredient 타입은 아직 11가지. 웹을 같이 고칠 때 타입으로 합친다
 */
const WEB_BASIC = [
  '고추장',
  '다진마늘',
  '굴소스',
  '물엿',
  '맛술',
  '케첩',
  '마요네즈',
  '들기름',
  '액젓',
];

/** 기본 재료 20가지 (웹 기본재료 화면과 같음). 사용자가 기본재료 화면에서 등록한다(#81, 가입 때 미리 넣지 않음). 냉장고에 있으면 세지 않고, 없으면 부족한 부재료로 센다. 물은 늘 있다고 본다(ALWAYS_HAVE) */
export const BASIC_INGREDIENTS: ReadonlySet<string> = new Set([
  ...Object.keys(BASIC),
  ...WEB_BASIC,
]);

/**
 * 부재료: 없어도 요리가 거의 되는 양념·향신 채소. 사전 분류 '양념'에 더해 손으로 고른다.
 * 이름 끝 글자(가루·잎)로 어림하지 않는다: 호박잎(쌈)·메밀가루(반죽)처럼 주재료가 빠진다
 */
// shortcut: 레시피 200개(B5)에서 사전에 없는 이름을 보고 고른 목록. 레시피가 늘면 사전에 '부재료' 칸을 둔다
const MINOR_EXTRA: ReadonlySet<string> = new Set([
  // 향신 채소 (사전 분류는 채소)
  '마늘',
  '생강',
  '홍고추',
  '청양고추',
  '풋고추',
  '쪽파',
  '다시마',
  '통마늘',
  '다진파',
  '마늘다진것',
  '마늘칩',
  // 사전에 없는 양념·향신료·육수
  '튀김기름',
  '파슬리가루',
  '파슬리',
  '바질',
  '건바질',
  '오레가노',
  '월계수잎',
  '이태리시즈닝',
  '토마토페이스트',
  '토마토소스',
  '발사믹소스',
  '칠리소스',
  '머스터드',
  '디종머스터드',
  '르네디종 홀그레인머스터',
  '와사비',
  '겨자가루',
  '강황가루',
  '계피가루',
  '생강가루',
  '생강즙',
  '파프리카가루',
  '파마산가루',
  '레몬즙',
  '라임주스',
  '가쓰오부시',
  '가다랑어포',
  '새우젓',
  '까나리액젓',
  '미소된장',
  '일식된장',
  '하얀된장',
  '타가토스',
  '베이킹파우더',
  '녹말',
  '라면스프',
  '쇠고기육수',
  '사골육수',
  '닭 육수',
  '국물용멸치', // 육수 내는 데만 쓴다 (사전 분류는 해산물, 2026-12-13 멸치에서 나눔)
  '쌀뜨물',
]);

/** 기본 재료를 다르게 적은 것: 기본 재료처럼 늘 있다고 보고 세지 않는다 (소금이 있는데 '볶은소금 없음'이 뜨지 않게) */
const BASIC_VARIANTS: ReadonlySet<string> = new Set([
  '볶은소금',
  '저염소금',
  '함초소금',
  '저염 간장',
  '검은 깨',
  '콩기름',
]);

/** 냉장고에 없어도 늘 있다고 보는 것: 물(기본재료 화면에 없음, #81)과 기본 재료를 다르게 적은 것 */
const ALWAYS_HAVE: ReadonlySet<string> = new Set(['물', ...BASIC_VARIANTS]);

/**
 * 냉장고 재료 이름 + 늘 있다고 보는 것 + 종류를 안 적은 레시피 이름(단방향). 추천·레시피 상세·장보기 담기가 같이 쓴다.
 * - 슬라이스치즈가 있으면 종류를 안 적은 "치즈" 자리를 채운다. 반대는 아니다 (치즈만 있으면 모짜렐라치즈는 없음)
 * - 다진마늘과 마늘은 서로 다른 재료다 (2026-12-13 결정): 다진마늘이 있어도 레시피의 마늘은 없다고 본다. 반대도 같다
 */
export const ownedNames = (names: string[]): Set<string> => {
  const set = new Set([...names, ...ALWAYS_HAVE]);
  for (const n of names) {
    const generic = GENERIC_OF.get(n);
    if (generic) set.add(generic);
  }
  return set;
};

const EXPIRING_DAYS = 1;

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** 실제 유통기한까지 남은 날 → 급함 (지난 것은 0: 상한 재료로 요리하라고 밀어주지 않는다) */
const URGENCY_BY_DAYS = [1, 0.8, 0.5, 0.3];

/**
 * 이 재료를 빨리 써야 하는 정도 0~1.
 * - 실제 유통기한: 오늘 1, 내일 0.8, 모레 0.5, 사흘 0.3, 그 뒤·지남 0. 냉동은 ×0.3
 * - 유통기한이 없는 냉장 재료: 넣은 날 + 보통 보관 일수로 어림해 절반만 (확실하지 않아서).
 *   어림한 날이 지났으면 0이 아니라 0.5: 날짜를 안 적은 고기·두부는 오래될수록 빨리 써야 한다
 * - 유통기한 없는 냉동·실온, 보관 일수를 모르는 재료: 0
 */
function urgency(
  item: FridgeItem,
  master: MasterInfo | undefined,
  today: string,
): number {
  const storage = item.storage ?? 'FRIDGE';
  if (item.expiryDate) {
    const d = daysBetween(today, item.expiryDate);
    const u = d < 0 ? 0 : (URGENCY_BY_DAYS[d] ?? 0);
    return storage === 'FREEZER' ? u * 0.3 : u;
  }
  if (storage !== 'FRIDGE' || !item.addedOn || !master?.shelfDays) return 0;
  const d = daysBetween(today, item.addedOn) + master.shelfDays;
  return d < 0 ? 0.5 : (URGENCY_BY_DAYS[d] ?? 0) * 0.5;
}

/** 요리 이름에 들어간 재료는 부재료로 보지 않는다 (들깨칼국수의 들깨가루, 카레의 카레가루) */
function inTitle(name: string, title: string): boolean {
  const stem = name.replace(/(가루|소스|즙|페이스트|육수)$/, '');
  return stem.length >= 2 && title.includes(stem);
}

const MINOR_WEIGHT = 0.3;
const ALMOST_LIMIT = 50;
/** almost에 넣는 부족한 재료(주재료+부재료) 최대 개수. 칸 제목 "조금만 더 있으면 돼요"에 맞게 (#86 리뷰, 정현) */
const ALMOST_MAX_MISSING = 5;

/**
 * 추천 규칙 (tasks.md B7, 2026-12-11 개편).
 * 레시피(식품안전나라)는 기본 재료를 빼도 재료가 보통 8~9개라, 재료를 모두 같게 세면 거의 다 "3개 이상 부족"으로 빠진다.
 * 그래서 주재료와 부재료(양념·향신 채소)를 나눠 센다.
 * - 냉장고 재료가 하나도 안 들어가면 뺀다 (2026-12-12: 하나라도 들어가면 추천. 부재료만 겹쳐도)
 * - readyNow: 가진 주재료 1개 이상, 부족한 주재료 0개, 부족한 부재료 2개 이하 (missing에 "고추장 없음"처럼 그대로 보인다)
 * - almost: 그 밖에 부족한 재료가 모두 5개 이하인 요리. 부족한 재료가 적은 순(화면의 "재료 N개 부족해요" 숫자, 부재료만 겹치는 요리는 맨 뒤) → 점수 순, 위에서 50개
 * - 점수(0~100): 20 + 가중 충족률(주재료 1, 부재료 0.3) × 40
 *   + 쓰는 주재료 수(최대 5개) × 3 + 급함 합(부재료는 0.3배) × 12(최대 25) − 부족한 주재료 8씩(2개까지) − 부족한 부재료 2씩(3개까지).
 *   감점에 상한을 둬서 많이 부족한 요리끼리도 충족률로 순서가 갈린다 (다 0점으로 뭉개지지 않게)
 */
export function recommend(
  fridge: FridgeItem[],
  recipes: RecipeRow[],
  today: string,
  masters: ReadonlyMap<string, MasterInfo> = new Map(),
): RecommendResponse {
  // 같은 이름이 여러 줄이면 가장 급한 줄로 본다. 종류가 있는 재료(슬라이스치즈)는 종류를 안 적은 이름(치즈)에도 급함을 넘긴다
  const urgencyOf = new Map<string, number>();
  const expiring = new Set<string>();
  for (const item of fridge) {
    const u = urgency(item, masters.get(item.name), today);
    const soon =
      item.expiryDate !== null &&
      daysBetween(today, item.expiryDate) >= 0 &&
      daysBetween(today, item.expiryDate) <= EXPIRING_DAYS;
    const mark = (key: string) => {
      urgencyOf.set(key, Math.max(urgencyOf.get(key) ?? 0, u));
      if (soon) expiring.add(key);
    };
    mark(item.name);
    const generic = GENERIC_OF.get(item.name);
    if (generic) mark(generic);
  }
  const isMinor = (name: string, title: string) =>
    (masters.get(name)?.category === '양념' || MINOR_EXTRA.has(name)) &&
    !inTitle(name, title);

  const result: RecommendResponse = { readyNow: [], almost: [] };
  // almost 정렬 키: 가진 주재료가 없으면(부재료만 겹침) 맨 뒤, 그다음 부족한 재료 수(화면에 보이는 숫자)
  const rank = new Map<Recommendation, number>();
  for (const recipe of recipes) {
    // 같은 재료가 두 줄이어도(국물용·고명용 대파) 한 번만 센다
    // 기본 재료는 냉장고에 있으면 세지 않고, 지웠으면 부족한 부재료로 센다 (#70). 다르게 적은 것(볶은소금 등)은 늘 있다고 본다
    const names = [...new Set(recipe.ingredients.map((i) => i.name))].filter(
      (n) =>
        !ALWAYS_HAVE.has(n) && !(BASIC_INGREDIENTS.has(n) && urgencyOf.has(n)),
    );
    const minor = new Set(
      names.filter((n) => BASIC_INGREDIENTS.has(n) || isMinor(n, recipe.title)),
    );
    const have = names.filter((n) => urgencyOf.has(n));
    const missing = names.filter((n) => !urgencyOf.has(n));
    const haveMain = have.filter((n) => !minor.has(n));
    const missingMain = missing.filter((n) => !minor.has(n)).length;
    const missingMinor = missing.length - missingMain;
    if (have.length === 0) continue;
    // 부재료만 겹치는 요리(양념장 등)가 "지금 만들 수 있어요"에 들지 않게, 그 칸은 주재료 하나를 가져야 한다
    const ready = haveMain.length > 0 && missingMain === 0 && missingMinor <= 2;
    if (!ready && missing.length > ALMOST_MAX_MISSING) continue;

    const weight = (n: string) => (minor.has(n) ? MINOR_WEIGHT : 1);
    const sum = (list: string[]) => list.reduce((s, n) => s + weight(n), 0);
    const coverage = sum(have) / sum(names);
    // 배지(usesExpiringSoon)가 부재료도 보므로 급함도 부재료를 가볍게 센다
    const urgent = have.reduce(
      (s, n) => s + (urgencyOf.get(n) ?? 0) * weight(n),
      0,
    );
    const score =
      20 +
      coverage * 40 +
      Math.min(haveMain.length, 5) * 3 +
      Math.min(urgent * 12, 25) -
      Math.min(missingMain, 2) * 8 -
      Math.min(missingMinor, 3) * 2;
    const rec: Recommendation = {
      recipe: { id: recipe.id, title: recipe.title, imageUrl: recipe.imageUrl },
      have,
      missing,
      usesExpiringSoon: have.some((n) => expiring.has(n)),
      score: Math.max(0, Math.min(100, Math.round(score))),
    };
    (ready ? result.readyNow : result.almost).push(rec);
    rank.set(
      rec,
      haveMain.length === 0 ? Number.MAX_SAFE_INTEGER : missing.length,
    );
  }
  // 동점이면 제목 순: DB가 주는 순서에 따라 매번 바뀌지 않게
  const byScore = (a: Recommendation, b: Recommendation) =>
    b.score - a.score || a.recipe.title.localeCompare(b.recipe.title, 'ko');
  result.readyNow.sort(byScore);
  // almost는 부족한 재료가 적은 순이 먼저: 점수만 보면 급한 재료를 많이 쓰는 요리가 5개 부족해도 1개 부족한 요리를 앞선다.
  // 화면의 "재료 N개 부족해요" 숫자와 순서를 맞춘다 (#86 리뷰)
  result.almost.sort((a, b) => rank.get(a)! - rank.get(b)! || byScore(a, b));
  // shortcut: 많이 부족한 요리까지 수백 개를 보내지 않게 위에서 자른다. 웹에 더 보기가 생기면 페이지로 나눈다
  result.almost = result.almost.slice(0, ALMOST_LIMIT);
  return result;
}
