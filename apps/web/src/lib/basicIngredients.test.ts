// 처음 넣어 둔 기본 재료만 냉장고 목록에서 숨기는지 확인. 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isPresetBasic } from './basicIngredients.ts';

const row = (name: string, quantity = 1, unit = '개', expiryDate: string | null = null) => ({ name, quantity, unit, expiryDate });

test('처음 넣어 둔 그대로인 기본 재료(1개, 기한 없음)만 숨긴다', () => {
  assert.equal(isPresetBasic(row('소금')), true);
  assert.equal(isPresetBasic(row('된장')), true);
  // 사용자가 직접 넣거나 고친 것은 보인다
  assert.equal(isPresetBasic(row('된장', 1, '개', '2026-12-20')), false);
  assert.equal(isPresetBasic(row('간장', 500, 'ml')), false);
  // 기본 재료가 아니면 늘 보인다
  assert.equal(isPresetBasic(row('계란')), false);
});
