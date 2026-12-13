/**
 * 서버 없이 화면을 만들 때 쓰는 가짜 API (VITE_USE_MOCK=false가 아니면 이걸 쓴다).
 * client.ts의 serverApi와 함수 이름·타입이 같아서 스위치만 끄면 실제 서버로 바뀐다.
 * 데이터는 메모리에만 있어서 앱을 다시 켜면 처음 상태로 돌아간다.
 */
import type {
  AuthUser,
  Ingredient,
  IngredientInput,
  IngredientMaster,
  Recipe,
  Recommendation,
  RecommendResponse,
  ShoppingItem,
  ShoppingItemInput,
} from '@whateatoday/shared';
import { basicInput, isBasicIngredient } from '../lib/basicIngredients.ts';
import { daysUntil, todayString } from '../lib/expiry.ts';
import type { Api } from './client';
import { ApiError, startAsGuest } from './http.ts';

/** 오늘 + days일을 '2026-12-05' 형식으로 (기기 날짜 기준이라 한국 시간 새벽에도 하루 밀리지 않음) */
const dayFromToday = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return todayString(d);
};

let seq = 100;
const newId = () => String(++seq);

let ingredients: Ingredient[] = [
  { id: '1', name: '계란', quantity: 6, unit: '개', storage: 'FRIDGE', expiryDate: dayFromToday(2), createdAt: dayFromToday(-3) },
  { id: '2', name: '대파', quantity: 1, unit: '대', storage: 'FRIDGE', expiryDate: dayFromToday(1), createdAt: dayFromToday(-5) },
  { id: '3', name: '김치', quantity: 500, unit: 'g', storage: 'FRIDGE', expiryDate: null, createdAt: dayFromToday(-10) },
  { id: '4', name: '밥', quantity: 2, unit: '공기', storage: 'FREEZER', expiryDate: dayFromToday(20), createdAt: dayFromToday(-2) },
  { id: '5', name: '두부', quantity: 1, unit: '모', storage: 'FRIDGE', expiryDate: dayFromToday(5), createdAt: dayFromToday(-1) },
  // 홈 '곧 상하는 재료' 표의 오늘·상한 것 줄을 시연하려고 넣었다
  { id: '6', name: '우유', quantity: 1, unit: '개', storage: 'FRIDGE', expiryDate: dayFromToday(0), createdAt: dayFromToday(-6) },
  { id: '7', name: '식빵', quantity: 4, unit: '장', storage: 'ROOM', expiryDate: dayFromToday(0), createdAt: dayFromToday(-3) },
  { id: '8', name: '햄', quantity: 1, unit: '개', storage: 'FRIDGE', expiryDate: dayFromToday(-2), createdAt: dayFromToday(-9) },
  // 기본재료 화면에서 등록해 둔 양념 (12-11부터 처음엔 비어 있고 사용자가 직접 고른다)
  ...['소금', '설탕', '간장', '고춧가루', '식용유', '참기름'].map((name, n): Ingredient => ({ id: String(50 + n), ...basicInput(name), createdAt: dayFromToday(-30) })),
];

// 사진: 식품안전나라 레시피 사진(서버 데이터와 같은 곳). 계란찜은 사진 없는 경우를 보려고 비워 둔다
const recipes: Recipe[] = [
  {
    id: 'r1',
    title: '김치볶음밥',
    imageUrl: 'https://www.foodsafetykorea.go.kr/uploadimg/cook/10_00215_2.png',
    ingredients: [
      { name: '김치', amount: '1컵' },
      { name: '밥', amount: '1공기' },
      { name: '계란', amount: '1개' },
      { name: '대파', amount: '1/3대' },
    ],
    steps: ['대파를 썰어 기름에 볶는다.', '김치를 넣고 볶는다.', '밥을 넣고 함께 볶는다.', '계란 프라이를 올린다.'],
  },
  {
    id: 'r2',
    title: '계란찜',
    imageUrl: null,
    ingredients: [
      { name: '계란', amount: '3개' },
      { name: '대파', amount: '약간' },
      // 실제 레시피처럼 기본 재료도 적혀 있다 (추천·부족 수·장보기에서는 빼고 셈)
      { name: '물', amount: '1/2컵' },
      { name: '소금', amount: '약간' },
    ],
    steps: ['계란을 풀고 물을 섞는다.', '대파를 넣고 약불에서 찐다.'],
  },
  {
    id: 'r3',
    title: '김치찌개',
    imageUrl: 'https://www.foodsafetykorea.go.kr/uploadimg/20230306/20230306022845_1678080525384.jpg',
    ingredients: [
      { name: '김치', amount: '2컵' },
      { name: '두부', amount: '1/2모' },
      { name: '돼지고기', amount: '150g' },
      { name: '대파', amount: '1/2대' },
      // 실제 레시피(식품안전나라)처럼 같은 재료가 두 줄인 경우
      { name: '대파', amount: '약간 (고명)' },
    ],
    steps: ['돼지고기와 김치를 볶는다.', '물을 붓고 끓인다.', '두부와 대파를 넣고 한소끔 더 끓인다.'],
  },
  {
    id: 'r4',
    title: '두부조림',
    imageUrl: 'https://www.foodsafetykorea.go.kr/uploadimg/cook/10_00652_2.png',
    ingredients: [
      { name: '두부', amount: '1모' },
      { name: '양파', amount: '1/2개' },
      { name: '고춧가루', amount: '1큰술' },
      { name: '대파', amount: '약간' },
    ],
    steps: ['두부를 부친다.', '양념과 양파를 넣고 졸인다.', '대파를 올린다.'],
  },
  {
    id: 'r5',
    title: '된장찌개',
    imageUrl: 'https://www.foodsafetykorea.go.kr/uploadimg/cook/10_00137_2.png',
    ingredients: [
      { name: '된장', amount: '2큰술' },
      { name: '애호박', amount: '1/3개' },
      { name: '감자', amount: '1개' },
      { name: '두부', amount: '1/2모' },
    ],
    steps: ['물에 된장을 푼다.', '감자와 애호박을 넣고 끓인다.', '두부를 넣는다.'],
  },
];

const masters: IngredientMaster[] = [
  // shelfDays는 서버 시드(master-seed-data.ts)와 같은 값
  { id: 'm1', name: '계란', category: '알류', shelfDays: 21, aliases: ['달걀'] },
  { id: 'm2', name: '대파', category: '채소', shelfDays: 7, aliases: ['파'] },
  { id: 'm3', name: '김치', category: '반찬', shelfDays: 30, aliases: ['배추김치'] },
  { id: 'm4', name: '두부', category: '콩류', shelfDays: 5, aliases: [] },
  { id: 'm5', name: '돼지고기', category: '육류', shelfDays: 3, aliases: ['돼지 앞다리살', '삼겹살'] },
  { id: 'm6', name: '양파', category: '채소', shelfDays: 30, aliases: [] },
  { id: 'm7', name: '밥', category: '곡류', shelfDays: 2, aliases: ['쌀밥', '공기밥'] },
  { id: 'm8', name: '감자', category: '채소', shelfDays: 30, aliases: [] },
  // 종류가 여럿인 재료: 서버처럼 "버섯"·"치즈" 자체는 없고 종류만 준다 (#114)
  { id: 'm9', name: '팽이버섯', category: '채소', shelfDays: 5, aliases: ['팽이'] },
  { id: 'm10', name: '표고버섯', category: '채소', shelfDays: 7, aliases: ['생 표고버섯', '생표고버섯'] },
  { id: 'm11', name: '모짜렐라치즈', category: '알·유제품', shelfDays: 14, aliases: ['모짜렐라', '피자치즈'] },
  { id: 'm12', name: '슬라이스치즈', category: '알·유제품', shelfDays: 30, aliases: [] },
];

// 로그인 화면용 가짜 계정. 재료·장보기는 사람별로 나누지 않는다
const guest: AuthUser = { id: 'guest', email: null, nickname: '게스트' };
const accounts = [{ user: { id: 'u1', email: 'test@example.com', nickname: '테스트' }, password: 'test1234' }];
let me = guest;
const findAccount = (email: string) => accounts.find((a) => a.user.email === email.trim().toLowerCase());

let shopping: ShoppingItem[] = [{ id: 's1', name: '우유', checked: false, fromRecipeId: null, quantity: 1 }];

/**
 * 추천 규칙. 서버 B7(apps/server/src/recommendations/recommend.ts)과 같게 둔다:
 * - 기본재료(소금·고추장 등)는 점수·"하나는 가져야 함"에서 빼고, 기본재료에 등록하지 않았으면 부족으로 센다. 물은 늘 있다고 본다. 같은 재료가 두 줄이어도(국물용·고명용 대파) 한 번만 센다
 * - 가진 재료가 0개면 뺀다. 부족 0개 → readyNow, 1~2개 → almost, 3개 이상 → 뺀다
 * - 점수 = 가진 재료 비율 × 100 + 유통기한이 오늘·내일인 재료를 쓰면 20 (이미 지난 재료는 가산점 없음)
 * - 점수가 같으면 제목 순
 */
export function recommend(fridge: Ingredient[], list: Recipe[], today = dayFromToday(0)): RecommendResponse {
  const isSoon = (date: string) => {
    const d = daysUntil(date, today);
    return d >= 0 && d <= 1; // 서버 EXPIRING_DAYS와 같게: 오늘·내일
  };

  const owned = new Set(fridge.map((i) => i.name));
  const expiring = new Set(fridge.filter((i) => i.expiryDate && isSoon(i.expiryDate)).map((i) => i.name));

  const result: RecommendResponse = { readyNow: [], almost: [] };
  for (const recipe of list) {
    const all = [...new Set(recipe.ingredients.map((i) => i.name))].filter((n) => n !== '물');
    // 점수·"하나는 가져야 함"은 기본재료를 빼고, 부족은 등록 안 한 기본재료까지 센다 (서버 recommend.ts와 같은 규칙)
    const names = all.filter((n) => !isBasicIngredient(n));
    if (names.length === 0) continue;
    const have = names.filter((n) => owned.has(n));
    const missing = all.filter((n) => !owned.has(n));
    if (have.length === 0 || missing.length > 2) continue;
    const usesExpiringSoon = have.some((n) => expiring.has(n));
    // 없는 기본재료도 분모에 넣는다 (서버 recommend.ts와 같은 규칙)
    const total = names.length + missing.filter((n) => isBasicIngredient(n)).length;
    const rec: Recommendation = {
      recipe: { id: recipe.id, title: recipe.title, imageUrl: recipe.imageUrl },
      have,
      missing,
      usesExpiringSoon,
      score: Math.round((have.length / total) * 100) + (usesExpiringSoon ? 20 : 0),
    };
    (missing.length === 0 ? result.readyNow : result.almost).push(rec);
  }
  const byScore = (a: Recommendation, b: Recommendation) =>
    b.score - a.score || a.recipe.title.localeCompare(b.recipe.title, 'ko');
  result.readyNow.sort(byScore);
  result.almost.sort(byScore);
  return result;
}

// 실제 서버처럼 비동기로 돌려준다. 응답을 복사해서 화면이 원본을 바꾸지 못하게 한다.
const ok = <T>(value: T): Promise<T> => Promise.resolve(structuredClone(value));
const notFound = (what: string) => Promise.reject(new Error(`${what}을(를) 찾을 수 없어요`));

export const mockApi: Api = {
  getIngredients: () =>
    ok([...ingredients].sort((a, b) => (a.expiryDate ?? '9999').localeCompare(b.expiryDate ?? '9999'))),
  addIngredient: (input: IngredientInput) => {
    const item: Ingredient = { ...input, id: newId(), createdAt: new Date().toISOString() };
    ingredients.push(item);
    return ok(item);
  },
  updateIngredient: (id, input) => {
    const item = ingredients.find((i) => i.id === id);
    if (!item) return notFound('재료');
    Object.assign(item, input);
    return ok(item);
  },
  deleteIngredient: (id) => {
    ingredients = ingredients.filter((i) => i.id !== id);
    return ok(undefined);
  },

  searchIngredientMasters: (q) =>
    ok(masters.filter((m) => [m.name, ...m.aliases].some((n) => n.includes(q.trim())))),

  getRecommendations: () => ok(recommend(ingredients, recipes)),
  getRecipe: (id) => {
    const recipe = recipes.find((r) => r.id === id);
    if (!recipe) return notFound('레시피');
    // 서버 recipe-detail.ts와 같은 규칙: 물은 늘 있고, 이름이 같아야 같은 재료다(다진마늘과 마늘은 다름, #100). 기본재료 줄도 fromFridge에 준다: 뺄지는 usedRows가 정한다 (#105)
    return ok({
      ...recipe,
      ingredients: recipe.ingredients.map((i) => {
        const rows = ingredients.filter((f) => f.name === i.name);
        return {
          ...i,
          have: i.name === '물' || rows.length > 0,
          fromFridge: rows.map((f) => ({ id: f.id, name: f.name })),
        };
      }),
    });
  },

  getShoppingItems: () => ok(shopping),
  // 이미 있으면 새로 만들지 않고, 산 것으로 체크돼 있었으면 푼다 (서버 shopping.service.ts와 같은 규칙)
  addShoppingItem: (input: ShoppingItemInput) => {
    const existing = shopping.find((i) => i.name === input.name);
    if (existing) {
      if (existing.checked) Object.assign(existing, { checked: false, quantity: 1 }); // 다시 살 때는 1개부터 (#109)
      return ok(existing);
    }
    const item: ShoppingItem = { id: newId(), name: input.name, checked: false, fromRecipeId: null, quantity: 1 };
    shopping.push(item);
    return ok(item);
  },
  setShoppingItemChecked: (id, checked) => {
    const item = shopping.find((i) => i.id === id);
    if (!item) return notFound('장보기 항목');
    item.checked = checked;
    return ok(item);
  },
  setShoppingItemQuantity: (id, quantity) => {
    const item = shopping.find((i) => i.id === id);
    if (!item) return notFound('장보기 항목');
    item.quantity = quantity;
    return ok(item);
  },
  deleteShoppingItem: (id) => {
    shopping = shopping.filter((i) => i.id !== id);
    return ok(undefined);
  },
  addMissingToShopping: (recipeId) => {
    const recipe = recipes.find((r) => r.id === recipeId);
    if (!recipe) return notFound('레시피');
    const skip = new Set(['물', ...[...ingredients, ...shopping.filter((i) => !i.checked)].map((i) => i.name)]); // 물은 늘 있다
    const added: ShoppingItem[] = [];
    for (const { name } of recipe.ingredients) {
      if (skip.has(name)) continue; // 냉장고에서 지운 기본 재료(소금 등)도 담는다 (#70)
      skip.add(name); // 같은 재료가 두 줄이어도 한 번만 담는다
      let item = shopping.find((i) => i.name === name); // 산 것으로 체크된 재료
      if (item) Object.assign(item, { checked: false, quantity: 1 });
      else shopping.push((item = { id: newId(), name, checked: false, fromRecipeId: recipeId, quantity: 1 }));
      added.push(item);
    }
    return ok(added);
  },

  getMe: () => ok(me),
  signup: ({ email, password, nickname }) => {
    if (findAccount(email)) return Promise.reject(new ApiError(409, '이미 가입된 이메일이에요'));
    const user = { id: newId(), email: email.trim().toLowerCase(), nickname: nickname.trim() };
    accounts.push({ user, password });
    me = user;
    startAsGuest(); // 가짜 데이터는 토큰을 저장하지 않아서, 첫 화면으로 되돌아가지 않게 "시작함"만 표시한다
    return ok<AuthUser>(user);
  },
  login: ({ email, password }) => {
    const account = findAccount(email);
    if (account?.password !== password) return Promise.reject(new ApiError(401, '이메일 또는 비밀번호가 맞지 않아요'));
    me = account.user;
    startAsGuest();
    return ok<AuthUser>(me);
  },
  logout: () => {
    me = guest;
    return ok(undefined);
  },
};
