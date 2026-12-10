import { recommend, type FridgeItem, type RecipeRow } from './recommend.js';

const recipe = (id: string, names: string[]): RecipeRow => ({
  id,
  title: id,
  imageUrl: `https://img/${id}.jpg`,
  ingredients: names.map((name) => ({ name })),
});
const item = (name: string, expiryDate: string | null = null): FridgeItem => ({
  name,
  expiryDate,
});
const TODAY = '2026-12-05';

describe('recommend', () => {
  it('부족 0개는 readyNow, 1~2개는 almost, 3개 이상은 뺀다', () => {
    const fridge = [item('계란'), item('대파')];
    const res = recommend(
      fridge,
      [
        recipe('ready', ['계란', '대파']),
        recipe('one', ['계란', '두부']),
        recipe('two', ['계란', '두부', '양파']),
        recipe('three', ['계란', '두부', '양파', '감자']),
      ],
      TODAY,
    );
    expect(res.readyNow.map((r) => r.recipe.id)).toEqual(['ready']);
    expect(res.almost.map((r) => r.recipe.id).sort()).toEqual(['one', 'two']);
  });

  it('같은 재료가 두 줄이어도 한 번만 센다 (국물용·고명용 대파)', () => {
    const res = recommend(
      [item('계란')],
      [recipe('r', ['계란', '대파', '대파'])],
      TODAY,
    );
    expect(res.almost[0].missing).toEqual(['대파']);
    expect(res.almost[0].have).toEqual(['계란']);
    expect(res.almost[0].score).toBe(50);
  });

  it('지운 기본 재료도 점수 분모에 넣어, 2개 부족이 1개 부족보다 위에 뜨지 않는다 (#70)', () => {
    const res = recommend(
      ['계란', '두부', '대파'].map((n) => item(n)),
      [
        recipe('a', ['계란', '소금', '후추']),
        recipe('b', ['계란', '두부', '대파', '양파']),
      ],
      TODAY,
    );
    expect(res.almost.map((r) => [r.recipe.id, r.score])).toEqual([
      ['b', 75],
      ['a', 33],
    ]);
  });

  it('기본 재료를 냉장고에서 지웠으면 부족으로 센다 (#70)', () => {
    const res = recommend(
      [item('계란'), item('물')],
      [
        recipe('a', ['계란', '물', '소금']),
        recipe('b', ['계란', '소금', '간장', '식초']),
      ],
      TODAY,
    );
    expect(res.readyNow).toEqual([]);
    expect(res.almost.map((r) => [r.recipe.id, r.missing, r.score])).toEqual([
      ['a', ['소금'], 50],
    ]);
  });

  it('냉장고에 같은 재료가 두 개여도 have에 한 번만', () => {
    const res = recommend(
      [item('계란'), item('계란')],
      [recipe('r', ['계란'])],
      TODAY,
    );
    expect(res.readyNow[0].have).toEqual(['계란']);
  });

  it('기본 재료가 냉장고에 있으면 have·점수에서 빼고, 부족으로도 세지 않는다', () => {
    const res = recommend(
      ['계란', '소금', '물', '간장', '된장'].map((n) => item(n)),
      [recipe('r', ['계란', '소금', '물', '간장', '된장', '고추장'])],
      TODAY,
    );
    expect(res.almost[0].have).toEqual(['계란']);
    expect(res.almost[0].missing).toEqual(['고추장']);
    expect(res.almost[0].score).toBe(50);
  });

  it('재료가 전부 기본 양념인 레시피는 추천하지 않는다', () => {
    const res = recommend([item('계란')], [recipe('r', ['소금', '물'])], TODAY);
    expect(res).toEqual({ readyNow: [], almost: [] });
  });

  it('가진 재료가 하나도 없으면 1~2개 부족이어도 추천하지 않는다 (빈 냉장고)', () => {
    const res = recommend([], [recipe('r', ['계란', '대파'])], TODAY);
    expect(res).toEqual({ readyNow: [], almost: [] });
  });

  it('유통기한이 오늘·내일인 재료를 쓰면 +20점, 이미 지난 재료는 가산점 없음, 점수 높은 순', () => {
    const fridge = [
      item('계란', '2026-12-06'),
      item('대파', '2026-12-07'),
      item('두부', '2026-12-04'),
      item('양파', TODAY),
    ];
    const res = recommend(
      fridge,
      [
        recipe('far', ['대파']),
        recipe('soon', ['계란']),
        recipe('expired', ['두부']),
        recipe('today', ['양파']),
      ],
      TODAY,
    );
    expect(
      res.readyNow.map((r) => [r.recipe.id, r.score, r.usesExpiringSoon]),
    ).toEqual([
      ['soon', 120, true],
      ['today', 120, true],
      ['expired', 100, false],
      ['far', 100, false],
    ]);
  });

  it('냉장고에 같은 재료가 기한 없음·임박으로 두 개면 임박으로 본다', () => {
    const res = recommend(
      [item('우유'), item('우유', '2026-12-06')],
      [recipe('r', ['우유'])],
      TODAY,
    );
    expect(res.readyNow[0].usesExpiringSoon).toBe(true);
  });

  it('응답에 레시피 id·제목·사진 주소를 담는다', () => {
    const res = recommend([item('계란')], [recipe('r', ['계란'])], TODAY);
    expect(res.readyNow[0].recipe).toEqual({
      id: 'r',
      title: 'r',
      imageUrl: 'https://img/r.jpg',
    });
  });
});
