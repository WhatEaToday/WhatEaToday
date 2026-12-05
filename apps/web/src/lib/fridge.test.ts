// 내 냉장고 정렬·임박 계산 확인. 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ingredient } from '@whateatoday/shared';
import { addDays, expiringSoon, ingredientDetail, josa, sortByExpiry } from './fridge.ts';

const item = (name: string, expiryDate: string | null): Ingredient => ({
  id: name, name, quantity: 1, unit: '개', storage: 'FRIDGE', expiryDate, createdAt: '2026-12-01',
});

test('유통기한 빠른 순, 기한 없음은 맨 뒤', () => {
  const sorted = sortByExpiry([item('김치', null), item('두부', '2026-12-09'), item('대파', '2026-12-05')]);
  assert.deepEqual(sorted.map((i) => i.name), ['대파', '두부', '김치']);
});

test('3일 이내·지난 재료만 임박', () => {
  const list = [item('지남', '2026-12-01'), item('D3', '2026-12-07'), item('D4', '2026-12-08'), item('없음', null)];
  assert.deepEqual(expiringSoon(list, '2026-12-04').map((i) => i.name), ['지남', 'D3']);
});

test('아래 줄 글자', () => {
  assert.equal(ingredientDetail(item('대파', '2026-12-05')), '1개 · 12월 5일까지');
  assert.equal(ingredientDetail(item('김치', null)), '1개');
});

test('날짜 더하기는 달을 넘어간다', () => {
  assert.equal(addDays('2026-12-28', 7), '2027-01-04');
});

test('조사', () => {
  assert.equal(`대파${josa('대파', '을', '를')}`, '대파를');
  assert.equal(`계란${josa('계란', '을', '를')}`, '계란을');
});
