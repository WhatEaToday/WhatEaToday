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

describe('toRecipeDetail', () => {
  it('재료마다 have를 붙인다: 같은 재료 두 줄은 같은 값, 기본 재료도 냉장고에 있어야 true (#70)', () => {
    const detail = toRecipeDetail(row, new Set(['대파', '소금']));
    expect(detail.ingredients).toEqual([
      { name: '대파', amount: '1대', have: true },
      { name: '두부', amount: '1/2모', have: false },
      { name: '대파', amount: '약간', have: true },
      { name: '소금', amount: '약간', have: true },
    ]);
  });

  it('레시피 칸은 그대로 담는다 (원문 순서 유지)', () => {
    const detail = toRecipeDetail(row, new Set());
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
