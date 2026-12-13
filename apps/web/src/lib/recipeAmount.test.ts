import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amountIn } from './recipeAmount.ts';

test('레시피에 적힌 양: 한 줄, 두 줄, 양이 비었거나 없는 재료', () => {
  const list = [
    { name: '양파', amount: '1/2개' },
    { name: '대파', amount: '1대' },
    { name: '대파', amount: '약간' },
    { name: '소금', amount: ' ' },
  ];
  assert.equal(amountIn(list, '양파'), '1/2개');
  assert.equal(amountIn(list, '대파'), '1대 + 약간');
  assert.equal(amountIn(list, '소금'), '');
  assert.equal(amountIn(list, '우유'), '');
});
