import { toRecipeDetail } from './recipe-detail.js';

const row = {
  id: 1,
  title: '된장국',
  imageUrl: null,
  steps: ['끓인다'],
  ingredients: [
    { name: '대파', amount: '1대' },
    { name: '두부', amount: '1/2모' },
    { name: '대파', amount: '약간' },
    { name: '소금', amount: '약간' },
  ],
};
const fridge = (...names: string[]) =>
  names.map((name, i) => ({ id: i + 1, name }));

describe('toRecipeDetail', () => {
  it('재료마다 have를 붙인다: 같은 재료 두 줄은 같은 값, 기본 재료도 냉장고에 있어야 true (#70)', () => {
    const detail = toRecipeDetail(row, fridge('대파', '소금'));
    expect(detail.ingredients.map((i) => [i.name, i.have])).toEqual([
      ['대파', true],
      ['두부', false],
      ['대파', true],
      ['소금', true],
    ]);
  });

  it('fromFridge: 그 자리를 채우는 냉장고 줄을 모두 준다. 기본 재료도 주고, 기본재료 화면 줄인지는 웹이 가린다 (#84)', () => {
    const detail = toRecipeDetail(row, fridge('대파', '소금', '대파'));
    expect(detail.ingredients.map((i) => i.fromFridge)).toEqual([
      [
        { id: '1', name: '대파' },
        { id: '3', name: '대파' },
      ],
      [],
      [
        { id: '1', name: '대파' },
        { id: '3', name: '대파' },
      ],
      [{ id: '2', name: '소금' }],
    ]);
  });

  it('다진마늘과 마늘은 다른 재료라 서로의 자리를 채우지 않는다', () => {
    const garlic = {
      ...row,
      ingredients: [
        { name: '마늘', amount: '1쪽' },
        { name: '다진마늘', amount: '1작은술' },
      ],
    };
    const [whole, minced] = toRecipeDetail(
      garlic,
      fridge('다진마늘'),
    ).ingredients;
    expect([whole.have, whole.fromFridge]).toEqual([false, []]);
    expect([minced.have, minced.fromFridge]).toEqual([
      true,
      [{ id: '1', name: '다진마늘' }],
    ]);
  });

  it('종류를 안 적은 레시피 줄(치즈)은 그 종류(슬라이스치즈)로 채우고 fromFridge에도 담는다. 반대는 안 된다', () => {
    const cheese = {
      ...row,
      ingredients: [
        { name: '치즈', amount: '1장' },
        { name: '모짜렐라치즈', amount: '50g' },
      ],
    };
    const [generic, specific] = toRecipeDetail(
      cheese,
      fridge('슬라이스치즈'),
    ).ingredients;
    expect([generic.have, generic.fromFridge]).toEqual([
      true,
      [{ id: '1', name: '슬라이스치즈' }],
    ]);
    expect([specific.have, specific.fromFridge]).toEqual([false, []]);
  });

  it('레시피 칸은 그대로 담는다 (원문 순서 유지)', () => {
    const detail = toRecipeDetail(row, []);
    expect(detail).toMatchObject({
      id: '1',
      title: '된장국',
      imageUrl: null,
      steps: ['끓인다'],
    });
    expect(detail.ingredients.map((i) => i.amount)).toEqual([
      '1대',
      '1/2모',
      '약간',
      '약간',
    ]);
  });
});
