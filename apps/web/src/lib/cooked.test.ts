// "만들었어요" 다 쓴 재료 후보 확인 (#84). 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ingredient, RecipeIngredient } from '@whateatoday/shared';
import { usedRows } from './cooked.ts';

const row = (id: string, name: string, extra: Partial<Ingredient> = {}): Ingredient => ({
  id, name, quantity: 2, unit: '개', storage: 'FRIDGE', expiryDate: '2026-12-20', createdAt: '2026-12-01', ...extra,
});
const part = (name: string, fromFridge: { id: string; name: string }[]): RecipeIngredient => ({ name, amount: '1개', have: fromFridge.length > 0, fromFridge });

test('서버가 준 냉장고 줄만, 냉장고 순서대로, 레시피에 두 줄이어도 한 번', () => {
  const fridge = [row('1', '두부'), row('2', '대파'), row('3', '계란'), row('4', '대파')];
  const leek = [{ id: '2', name: '대파' }, { id: '4', name: '대파' }];
  const rows = usedRows([part('대파', leek), part('계란', [{ id: '3', name: '계란' }]), part('대파', leek), part('양파', [])], fridge);
  assert.deepEqual(rows.map((r) => r.id), ['2', '3', '4']);
});

test('레시피의 마늘 자리를 채우는 다진마늘도 후보 (서버 fromFridge)', () => {
  const rows = usedRows([part('마늘', [{ id: '9', name: '다진마늘' }])], [row('9', '다진마늘')]);
  assert.deepEqual(rows.map((r) => r.name), ['다진마늘']);
});

test('기본재료 화면에서 넣은 줄(1개, 기한 없음)은 빼고, 직접 넣은 된장은 남긴다', () => {
  const fridge = [row('1', '고추장', { quantity: 1, expiryDate: null }), row('2', '된장', { expiryDate: '2027-01-01' })];
  const rows = usedRows([part('고추장', [{ id: '1', name: '고추장' }]), part('된장', [{ id: '2', name: '된장' }])], fridge);
  assert.deepEqual(rows.map((r) => r.name), ['된장']);
});

test('fromFridge가 없는 응답(예전 서버)이면 후보 없음', () => {
  assert.deepEqual(usedRows([{ name: '두부', amount: '1모', have: true }], [row('1', '두부')]), []);
});
