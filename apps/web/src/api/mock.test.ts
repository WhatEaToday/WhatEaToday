// 가짜 추천 규칙이 tasks.md의 추천 로직과 같은지 확인한다. 실행: npm test -w mobile
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ingredient, Recipe } from '@whateatoday/shared';
import { recommend } from './mock.ts';

const item = (name: string, expiryDate: string | null = null): Ingredient => ({
  id: name, name, quantity: 1, unit: '개', storage: 'FRIDGE', expiryDate, createdAt: '2026-12-01',
});
const recipe = (id: string, names: string[]): Recipe => ({
  id, title: id, imageUrl: null, ingredients: names.map((name) => ({ name, amount: '' })), steps: [],
});

test('부족 0개는 readyNow, 1~2개는 almost, 3개 이상은 제외', () => {
  const fridge = [item('계란'), item('대파')];
  const res = recommend(fridge, [
    recipe('ready', ['계란', '대파']),
    recipe('one', ['계란', '김치']),
    recipe('three', ['계란', '김치', '두부', '양파']),
  ], '2026-12-01');
  assert.deepEqual(res.readyNow.map((r) => r.recipe.id), ['ready']);
  assert.deepEqual(res.almost.map((r) => r.recipe.id), ['one']);
  assert.deepEqual(res.almost[0].missing, ['김치']);
});

test('유통기한 3일 이내 재료를 쓰면 +20점, 점수 높은 순', () => {
  const fridge = [item('계란', '2026-12-04'), item('두부', '2026-12-10')];
  const res = recommend(fridge, [recipe('tofu', ['두부']), recipe('egg', ['계란'])], '2026-12-01');
  assert.deepEqual(res.readyNow.map((r) => [r.recipe.id, r.score, r.usesExpiringSoon]), [
    ['egg', 120, true],
    ['tofu', 100, false],
  ]);
});

test('같은 재료가 두 줄이어도 한 번만 센다', () => {
  const res = recommend([item('계란')], [recipe('dup', ['계란', '대파', '대파'])], '2026-12-01');
  assert.deepEqual(res.almost[0].missing, ['대파']);
  assert.deepEqual(res.almost[0].have, ['계란']);
});
