// 내 냉장고 정렬·임박 계산 확인. 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ingredient } from '@whateatoday/shared';
import { addDays, expiringSoon, ingredientDetail, josa, shelfLabel, soonTable, sortByExpiry } from './fridge.ts';

const item = (name: string, expiryDate: string | null): Ingredient => ({
  id: name, name, quantity: 1, unit: '개', storage: 'FRIDGE', expiryDate, createdAt: '2026-12-01',
});

test('유통기한 빠른 순, 기한 없음은 맨 뒤', () => {
  const sorted = sortByExpiry([item('김치', null), item('두부', '2026-12-09'), item('대파', '2026-12-05')]);
  assert.deepEqual(sorted.map((i) => i.name), ['대파', '두부', '김치']);
});

test('곧 상하는 재료는 내일까지·지난 것', () => {
  const list = [item('지남', '2026-12-01'), item('오늘', '2026-12-04'), item('내일', '2026-12-05'), item('D2', '2026-12-06'), item('없음', null)];
  assert.deepEqual(expiringSoon(list, '2026-12-04').map((i) => i.name), ['지남', '오늘', '내일']);
  const t = soonTable(list, '2026-12-04');
  assert.deepEqual([t.today, t.tomorrow, t.spoiled].map((g) => g.map((i) => i.name)), [['오늘'], ['내일'], ['지남']]);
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

test('보관 기간 글자', () => {
  assert.deepEqual([7, 14, 30, 60, 5, 21].map(shelfLabel), ['1주', '2주', '한 달', '2달', '5일', '3주']);
});
