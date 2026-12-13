// 장보기에서 산 재료의 기본값 확인. 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { IngredientMaster } from '@whateatoday/shared';
import { isBasicItem } from './basicIngredients.ts';
import { boughtInput, shelfDaysOf } from './bought.ts';

const egg = { id: '1', name: '계란', aliases: ['달걀'], category: '유제품', shelfDays: 21 } as IngredientMaster;

test('보관 일수는 이름이나 별칭이 똑같을 때만', () => {
  assert.equal(shelfDaysOf('계란', [egg]), 21);
  assert.equal(shelfDaysOf('달걀', [egg]), 21);
  assert.equal(shelfDaysOf('계란말이', [egg]), null);
  assert.equal(shelfDaysOf('계란'), null);
});

test('종류를 안 적은 이름은 그 종류 중 가장 짧은 보관 일수', () => {
  const of = (name: string, shelfDays: number) => ({ id: name, name, aliases: [], category: null, shelfDays }) as IngredientMaster;
  assert.equal(shelfDaysOf('치즈', [of('슬라이스치즈', 30), of('모짜렐라치즈', 14)]), 14);
  // '멸치'로 검색하면 멸치육수(3일)도 오지만 멸치의 종류가 아니다
  assert.equal(shelfDaysOf('멸치', [of('멸치육수', 3), of('잔멸치', 60)]), 60);
});

test('기본값: 1개 · 냉장 · 오늘 + 보관 일수, 모르면 기한 없음', () => {
  assert.deepEqual(boughtInput('계란', 21, '2026-12-13'), { name: '계란', quantity: 1, unit: '개', storage: 'FRIDGE', expiryDate: '2027-01-03' });
  assert.equal(boughtInput('대게', null, '2026-12-13').expiryDate, null);
  assert.equal(boughtInput('우유', 7, '2026-12-13', 3).quantity, 3); // 장보기에서 3개로 고름
});

test('소금 같은 기본재료는 냉장고 목록이 아니라 기본재료로 들어간다', () => {
  assert.ok(isBasicItem(boughtInput('소금', 365, '2026-12-13')));
});
