import { readFileSync } from 'node:fs';
import {
  BASIC_INGREDIENTS,
  ownedNames,
  recommend,
  type FridgeItem,
  type MasterInfo,
  type RecipeRow,
} from './recommend.js';

const recipe = (
  id: string,
  names: string[],
  title: string = id,
): RecipeRow => ({
  id,
  title,
  imageUrl: `https://img/${id}.jpg`,
  ingredients: names.map((name) => ({ name })),
});
const item = (
  name: string,
  expiryDate: string | null = null,
  extra: Partial<FridgeItem> = {},
): FridgeItem => ({ name, expiryDate, ...extra });
const TODAY = '2026-12-05';
const MASTERS = new Map<string, MasterInfo>([
  ['고추장', { category: '양념', shelfDays: null }],
  ['카레가루', { category: '양념', shelfDays: null }],
  ['닭고기', { category: '육류', shelfDays: 2 }],
]);
const run = (fridge: FridgeItem[], recipes: RecipeRow[]) =>
  recommend(fridge, recipes, TODAY, MASTERS);
const ids = (list: { recipe: { id: string } }[]) =>
  list.map((r) => r.recipe.id).sort();

describe('recommend', () => {
  it('부족한 주재료 0개는 readyNow, 재료가 하나라도 들어가면 나머지는 모두 almost (덜 부족한 순)', () => {
    const res = run(
      [item('계란'), item('대파')],
      [
        recipe('ready', ['계란', '대파']),
        recipe('one', ['계란', '두부']),
        recipe('two', ['계란', '두부', '양파']),
        recipe('three', ['계란', '두부', '양파', '감자']),
        recipe('none', ['두부', '양파']),
      ],
    );
    expect(ids(res.readyNow)).toEqual(['ready']);
    expect(res.almost.map((r) => r.recipe.id)).toEqual(['one', 'two', 'three']);
  });

  it('부족한 재료가 5개를 넘으면 almost에서 빼고, 5개까지는 0점으로 뭉개지지 않는다 (#86 리뷰)', () => {
    const res = run(
      [item('계란')],
      [
        recipe('five', ['계란', '두부', '양파', '감자', '당근', '애호박']),
        recipe('six', ['계란', '두부', '양파', '감자', '당근', '애호박', '무']),
      ],
    );
    // 20 + 1/6 × 40 + 3 − 16 = 13.7
    expect(res.almost.map((r) => [r.recipe.id, r.score])).toEqual([
      ['five', 14],
    ]);
  });

  it('양념·향신 채소(부재료)는 2개까지 없어도 readyNow, missing에는 그대로 보인다', () => {
    const res = run(
      [item('계란'), item('대파')],
      [
        recipe('minor2', ['계란', '대파', '고추장', '마늘']),
        recipe('minor3', ['계란', '대파', '고추장', '마늘', '생강']),
      ],
    );
    expect(ids(res.readyNow)).toEqual(['minor2']);
    expect(res.readyNow[0].missing).toEqual(['고추장', '마늘']);
    // 주재료는 다 있고 부재료만 3개 없으면 almost (주재료 2개 없는 요리보다 나쁘게 보지 않는다)
    expect(ids(res.almost)).toEqual(['minor3']);
  });

  it('부재료가 더 부족하면 점수가 내려간다 (주재료 2 + 부재료 2도 almost)', () => {
    const res = run(
      [item('계란')],
      [
        recipe('ok', ['계란', '두부', '양파', '고추장']),
        recipe('over', ['계란', '두부', '양파', '고추장', '마늘']),
      ],
    );
    expect(res.almost.map((r) => r.recipe.id)).toEqual(['ok', 'over']);
  });

  it('요리 이름에 들어간 양념은 주재료로 본다 (카레의 카레가루)', () => {
    const res = run(
      [item('감자')],
      [
        recipe('curry', ['감자', '카레가루'], '감자카레'),
        recipe('stir', ['감자', '카레가루'], '감자볶음'),
      ],
    );
    expect(ids(res.almost)).toEqual(['curry']);
    expect(ids(res.readyNow)).toEqual(['stir']);
  });

  it('가진 것이 부재료뿐이어도 들어가면 almost로 추천한다', () => {
    const res = run([item('마늘')], [recipe('r', ['마늘', '두부'])]);
    expect(ids(res.almost)).toEqual(['r']);
    expect(res.readyNow).toEqual([]);
  });

  it('냉장고에 있는 기본 재료만 겹치는 요리는 추천하지 않는다 (소금만 있어도 모든 요리가 뜨지 않게)', () => {
    const res = run([item('소금')], [recipe('r', ['소금', '두부'])]);
    expect(res).toEqual({ readyNow: [], almost: [] });
  });

  it('같은 재료가 두 줄이어도 한 번만 센다 (국물용·고명용 대파)', () => {
    const res = run([item('계란')], [recipe('r', ['계란', '대파', '대파'])]);
    expect(res.almost[0].missing).toEqual(['대파']);
    expect(res.almost[0].have).toEqual(['계란']);
    // 20 + 충족 1/2 × 40 + 주재료 1개 × 3 − 부족 주재료 8
    expect(res.almost[0].score).toBe(35);
  });

  it('냉장고에 같은 재료가 두 개여도 have에 한 번만', () => {
    const res = run([item('계란'), item('계란')], [recipe('r', ['계란'])]);
    expect(res.readyNow[0].have).toEqual(['계란']);
  });

  it('냉장고에 있는 기본 재료는 have·missing·점수에서 뺀다', () => {
    const res = run(
      ['계란', '소금', '물', '간장', '된장'].map((n) => item(n)),
      [recipe('r', ['계란', '소금', '물', '간장', '된장', '고추장'])],
    );
    expect(res.readyNow[0].have).toEqual(['계란']);
    expect(res.readyNow[0].missing).toEqual(['고추장']);
  });

  it('냉장고에서 지운 기본 재료는 부족한 부재료로 센다 (#70)', () => {
    const res = run(
      [item('계란'), item('물')],
      [
        recipe('one', ['계란', '물', '소금']),
        recipe('three', ['계란', '소금', '간장', '참기름']),
      ],
    );
    expect(ids(res.readyNow)).toEqual(['one']);
    expect(res.readyNow[0].missing).toEqual(['소금']);
    // 부재료만 3개 부족: 주재료는 다 있어서 almost
    expect(ids(res.almost)).toEqual(['three']);
    // 소금이 빠진 만큼 점수가 내려간다: 20 + 1/1.3 × 40 + 3 − 2
    expect(res.readyNow[0].score).toBe(52);
  });

  it('물은 냉장고에 없어도 있다고 보고, 기본재료 화면의 액젓은 부재료로 센다 (#81)', () => {
    const res = run(
      [item('계란')],
      [recipe('soup', ['계란', '물']), recipe('fish', ['계란', '액젓'])],
    );
    expect(ids(res.readyNow)).toEqual(['fish', 'soup']);
    expect(res.readyNow.find((r) => r.recipe.id === 'soup')!.missing).toEqual(
      [],
    );
    expect(res.readyNow.find((r) => r.recipe.id === 'fish')!.missing).toEqual([
      '액젓',
    ]);
  });

  it('다진마늘과 마늘은 다른 재료다: 서로의 자리를 채우지 않는다 (2026-12-13)', () => {
    const res = run(
      [item('계란'), item('다진마늘', TODAY)],
      [
        recipe('garlic', ['계란', '마늘']),
        recipe('minced', ['계란', '다진마늘']),
      ],
    );
    const find = (id: string) => res.readyNow.find((r) => r.recipe.id === id)!;
    expect(find('garlic').missing).toEqual(['마늘']);
    expect(find('garlic').usesExpiringSoon).toBe(false);
    expect(find('minced').missing).toEqual([]);
    expect(ownedNames(['다진마늘']).has('마늘')).toBe(false);
    expect(ownedNames(['마늘']).has('다진마늘')).toBe(false);
  });

  it('재료가 전부 기본 양념인 레시피는 추천하지 않는다', () => {
    const res = run([item('계란')], [recipe('r', ['소금', '물'])]);
    expect(res).toEqual({ readyNow: [], almost: [] });
  });

  it('가진 재료가 하나도 없으면 추천하지 않는다 (빈 냉장고)', () => {
    const res = run([], [recipe('r', ['계란', '대파'])]);
    expect(res).toEqual({ readyNow: [], almost: [] });
  });

  it('유통기한이 급한 재료를 쓰는 요리가 위로, 지난 재료는 가산점 없음, 냉동은 조금만', () => {
    const res = run(
      [
        item('계란', TODAY),
        item('대파', '2026-12-10'),
        item('두부', '2026-12-04'),
        item('양파', TODAY, { storage: 'FREEZER' }),
      ],
      [
        recipe('soon', ['계란']),
        recipe('far', ['대파']),
        recipe('expired', ['두부']),
        recipe('frozen', ['양파']),
      ],
    );
    expect(
      res.readyNow.map((r) => [r.recipe.id, r.score, r.usesExpiringSoon]),
    ).toEqual([
      ['soon', 75, true],
      ['frozen', 67, true],
      ['expired', 63, false],
      ['far', 63, false],
    ]);
  });

  it('유통기한이 없는 냉장 재료는 넣은 날 + 보통 보관 일수로 어림한다 (실온은 어림 안 함)', () => {
    const score = (extra: Partial<FridgeItem>) =>
      run([item('닭고기', null, extra)], [recipe('r', ['닭고기'])]).readyNow[0]
        .score;
    // 오늘 넣은 닭고기(보관 2일): 모레 → 0.5 × 절반
    expect(score({ addedOn: TODAY })).toBe(66);
    // 사흘 전에 넣어 어림한 날이 지났으면 0.5
    expect(score({ addedOn: '2026-12-02' })).toBe(69);
    expect(score({ addedOn: '2026-12-02', storage: 'ROOM' })).toBe(63);
    expect(score({})).toBe(63);
  });

  it('부족이 가장 많은 almost도 점수가 0으로 뭉개지지 않는다', () => {
    const res = run(
      [item('계란')],
      [recipe('r', ['계란', '두부', '양파', '고추장'])],
    );
    // 20 + 1/3.3 × 40 + 3 − 16 − 2
    expect(res.almost[0].score).toBe(17);
  });

  it('기본 재료를 다르게 적은 것(볶은소금·저염 간장)은 세지 않는다', () => {
    const res = run(
      [item('계란')],
      [recipe('r', ['계란', '볶은소금', '저염 간장'])],
    );
    expect(res.readyNow[0].missing).toEqual([]);
  });

  it('냉장고에 같은 재료가 기한 없음·임박으로 두 개면 임박으로 본다', () => {
    const res = run(
      [item('우유'), item('우유', '2026-12-06')],
      [recipe('r', ['우유'])],
    );
    expect(res.readyNow[0].usesExpiringSoon).toBe(true);
  });

  it('응답에 레시피 id·제목·사진 주소를 담는다', () => {
    const res = run([item('계란')], [recipe('r', ['계란'])]);
    expect(res.readyNow[0].recipe).toEqual({
      id: 'r',
      title: 'r',
      imageUrl: 'https://img/r.jpg',
    });
  });

  it('almost는 부족한 재료가 적은 순이 먼저 (급한 재료를 많이 써도 5개 부족한 요리가 1개 부족한 요리를 앞서지 않는다)', () => {
    const res = run(
      [item('계란', TODAY), item('두부', TODAY), item('대파')],
      [
        recipe('one', ['대파', '양파']),
        recipe('five', [
          '계란',
          '두부',
          '양파',
          '감자',
          '당근',
          '애호박',
          '무',
        ]),
      ],
    );
    expect(res.almost.map((r) => r.recipe.id)).toEqual(['one', 'five']);
  });

  it('부재료만 겹치는 요리는 부족한 것이 없어도 readyNow가 아니라 almost', () => {
    const res = run([item('마늘')], [recipe('sauce', ['마늘', '고추장'])]);
    expect(res.readyNow).toEqual([]);
    expect(ids(res.almost)).toEqual(['sauce']);
  });

  it('almost는 위에서 50개까지만', () => {
    const many = Array.from({ length: 60 }, (_, i) =>
      recipe(`r${i}`, ['계란', '두부']),
    );
    expect(run([item('계란')], many).almost).toHaveLength(50);
  });

  it('almost 순서는 화면의 부족 개수(주재료+부재료)와 같고, 부재료만 겹치는 요리는 맨 뒤 (#86 리뷰)', () => {
    const res = run(
      [item('계란'), item('대파'), item('마늘')],
      [
        recipe('sauce', ['마늘', '고추장']),
        recipe('minor3', ['계란', '대파', '고추장', '생강', '홍고추']),
        recipe('two', ['계란', '두부', '돼지고기']),
      ],
    );
    expect(res.almost.map((r) => [r.recipe.id, r.missing.length])).toEqual([
      ['two', 2],
      ['minor3', 3],
      ['sauce', 1],
    ]);
  });

  it('서버 기본재료는 웹 기본재료 화면(BASIC_CHOICES) + 물과 같다 (2026-12-13 웹 기준 통일)', () => {
    const web = readFileSync(
      new URL('../../../web/src/lib/basicIngredients.ts', import.meta.url),
      'utf8',
    );
    const block = web
      .slice(web.indexOf('export const BASIC_CHOICES'))
      .split('];')[0]
      .replace(/\/\/.*$/gm, '');
    // 따옴표로 적힌 이름 (filter 안의 '물'은 빼는 조건이라 제외) + SERVER_BASIC 11가지(물 포함)
    const named = [...block.matchAll(/'([^']+)'/g)]
      .map((m) => m[1])
      .filter((n) => n !== '물');
    const serverBasic = [
      '물',
      '소금',
      '후추',
      '설탕',
      '식용유',
      '간장',
      '참기름',
      '참깨',
      '식초',
      '고춧가루',
      '된장',
    ];
    expect([...BASIC_INGREDIENTS].sort()).toEqual(
      [...serverBasic, ...named].sort(),
    );
    expect(BASIC_INGREDIENTS.size).toBe(20);
  });

  it('웹에서 더한 기본재료(고추장 등)도 등록해 두면 세지 않고, 없으면 부족한 양념으로 센다', () => {
    const res = run(
      [item('두부'), item('고추장')],
      [recipe('r', ['두부', '고추장', '굴소스'])],
    );
    expect(res.readyNow[0].have).toEqual(['두부']);
    expect(res.readyNow[0].missing).toEqual(['굴소스']);
  });

  it('종류가 적힌 재료(슬라이스치즈)는 종류를 안 적은 레시피(치즈)를 채운다. 반대는 안 된다', () => {
    const res = run(
      [item('슬라이스치즈', TODAY)],
      [recipe('generic', ['치즈']), recipe('specific', ['모짜렐라치즈'])],
    );
    expect(ids(res.readyNow)).toEqual(['generic']);
    expect(res.readyNow[0].have).toEqual(['치즈']);
    expect(res.readyNow[0].usesExpiringSoon).toBe(true);
    expect(res.almost).toEqual([]);

    // 반대로 '치즈'만 있어도 '모짜렐라치즈' 레시피는 채우지 못한다
    const reverse = run([item('치즈')], [recipe('specific', ['모짜렐라치즈'])]);
    expect(reverse.readyNow).toEqual([]);
    expect(reverse.almost).toEqual([]);
  });
});
