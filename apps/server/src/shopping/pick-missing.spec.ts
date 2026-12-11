import { pickMissing } from './pick-missing.js';

describe('pickMissing', () => {
  it('같은 재료가 두 줄이어도 한 번만, 원문 순서대로', () => {
    expect(pickMissing(['대파', '두부', '대파'], new Set(), new Set())).toEqual(
      ['대파', '두부'],
    );
  });

  it('냉장고에 있거나 이미 장보기에 있으면 뺀다', () => {
    expect(
      pickMissing(
        ['계란', '대파', '두부'],
        new Set(['계란']),
        new Set(['두부']),
      ),
    ).toEqual(['대파']);
  });

  it('기본 재료도 냉장고에 없으면 담는다 (#70)', () => {
    expect(
      pickMissing(['소금', '물', '고추장'], new Set(['물']), new Set()),
    ).toEqual(['소금', '고추장']);
  });
});
