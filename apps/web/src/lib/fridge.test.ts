// 내 냉장고 정렬·임박 계산 확인. 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ingredient } from '@whateatoday/shared';
import { addDays, expiringSoon, ingredientDetail, josa, shelfLabel, soonTitle, sortByExpiry } from './fridge.ts';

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
  // ㄹ 받침은 '으로'가 아니라 '로'
  assert.equal(`마늘${josa('마늘', '으로', '로')}`, '마늘로');
  assert.equal(`달걀${josa('달걀', '으로', '로')}`, '달걀로');
  assert.equal(`계란${josa('계란', '으로', '로')}`, '계란으로');
  assert.equal(`대파${josa('대파', '으로', '로')}`, '대파로');
  assert.equal(`마늘${josa('마늘', '이', '가')}`, '마늘이');
});

test('알림 제목은 곧 상하는 재료 중 가장 늦은 날로', () => {
  const item = (expiryDate: string) => ({ id: expiryDate, name: 'x', quantity: 1, unit: '개', storage: 'FRIDGE' as const, expiryDate, createdAt: '2026-12-01' });
  assert.equal(soonTitle([item('2026-12-05'), item('2026-12-06')], '2026-12-04'), '이틀 안에 상해요');
  assert.equal(soonTitle([item('2026-12-04')], '2026-12-04'), '오늘 안에 상해요');
  // 모두 이미 지났으면 '안에 상해요'가 아니다 (#57 리뷰)
  assert.equal(soonTitle([item('2026-12-03')], '2026-12-04'), '유통기한이 지났어요');
  assert.equal(soonTitle([item('2026-12-03'), item('2026-12-05')], '2026-12-04'), '하루 안에 상해요');
  assert.equal(soonTitle([item('2026-12-07')], '2026-12-04'), '3일 안에 상해요');
});

test('보관 기간 글자', () => {
  assert.deepEqual([7, 14, 30, 60, 5, 21].map(shelfLabel), ['1주', '2주', '한 달', '2달', '5일', '3주']);
});
