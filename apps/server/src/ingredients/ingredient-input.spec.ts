import { BadRequestException } from '@nestjs/common';
import {
  parseDate,
  parseIngredientInput,
  toDateString,
} from './ingredient-input.js';

const valid = {
  name: ' 계란 ',
  quantity: 6,
  unit: '개',
  storage: 'FRIDGE',
  expiryDate: '2026-12-05',
};

describe('parseIngredientInput (추가: 모든 칸 필요)', () => {
  it('맞는 입력은 이름 공백을 지우고 날짜를 UTC 자정 Date로 바꾼다', () => {
    expect(parseIngredientInput(valid)).toEqual({
      name: '계란',
      quantity: 6,
      unit: '개',
      storage: 'FRIDGE',
      expiryDate: new Date('2026-12-05T00:00:00.000Z'),
    });
  });

  it('유통기한 null은 그대로 null', () => {
    expect(
      parseIngredientInput({ ...valid, expiryDate: null }).expiryDate,
    ).toBeNull();
  });

  it.each([
    ['본문이 객체가 아님', null],
    ['이름 없음', { ...valid, name: undefined }],
    ['이름이 공백뿐', { ...valid, name: '  ' }],
    ['이름이 51자', { ...valid, name: '가'.repeat(51) }],
    ['수량이 문자열', { ...valid, quantity: '6' }],
    ['수량 0', { ...valid, quantity: 0 }],
    ['수량 무한대', { ...valid, quantity: Infinity }],
    ['수량 10001', { ...valid, quantity: 10001 }],
    ['단위 없음', { ...valid, unit: '' }],
    ['단위 11자', { ...valid, unit: '가'.repeat(11) }],
    ['보관 위치 틀림', { ...valid, storage: 'GARAGE' }],
    ['유통기한 빠짐', { ...valid, expiryDate: undefined }],
  ])('%s → 400', (_label, body) => {
    expect(() => parseIngredientInput(body)).toThrow(BadRequestException);
  });
});

describe('parseIngredientInput (수정: 보낸 칸만)', () => {
  it('보내지 않은 칸은 결과에 없다 (유통기한이 지워지지 않게)', () => {
    expect(parseIngredientInput({ quantity: 3 }, { partial: true })).toEqual({
      quantity: 3,
    });
  });

  it('expiryDate: null은 지우라는 뜻으로 남긴다', () => {
    expect(
      parseIngredientInput({ expiryDate: null }, { partial: true }),
    ).toEqual({ expiryDate: null });
  });

  it('수정이어도 보낸 칸은 검사한다', () => {
    expect(() =>
      parseIngredientInput({ quantity: -1 }, { partial: true }),
    ).toThrow(BadRequestException);
  });

  it('아무 칸도 없으면 400', () => {
    expect(() => parseIngredientInput({}, { partial: true })).toThrow(
      BadRequestException,
    );
  });
});

describe('날짜', () => {
  it('YYYY-MM-DD를 UTC 자정으로 읽고 같은 문자열로 되돌린다', () => {
    const d = parseDate('2026-12-31');
    expect(d.toISOString()).toBe('2026-12-31T00:00:00.000Z');
    expect(toDateString(d)).toBe('2026-12-31');
  });

  it.each([
    '2026-02-30',
    '2026-13-01',
    '12/05/2026',
    '2026-1-5',
    '',
    '0000-01-01', // JS는 받지만 PostgreSQL에는 0년이 없어 500이 난다
    '1999-12-31',
    '2101-01-01',
  ])('없는 날짜·틀린 형식 %s → 400', (s) => {
    expect(() => parseDate(s)).toThrow(BadRequestException);
  });
});
