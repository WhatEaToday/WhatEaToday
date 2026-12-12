// 기본재료 화면에서 넣은 양념만 냉장고 목록에서 숨기는지 확인. 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isBasicItem } from './basicIngredients.ts';

const row = (name: string, quantity = 1, unit = '개', expiryDate: string | null = null) => ({ name, quantity, unit, expiryDate });

test('기본재료 화면에서 넣은 양념(1개, 기한 없음)만 숨긴다', () => {
  assert.equal(isBasicItem(row('소금')), true);
  assert.equal(isBasicItem(row('된장')), true);
  assert.equal(isBasicItem(row('고추장')), true);
  // 사용자가 직접 넣거나 고친 것은 보인다
  assert.equal(isBasicItem(row('된장', 1, '개', '2026-12-20')), false);
  assert.equal(isBasicItem(row('간장', 500, 'ml')), false);
  // 기본 재료가 아니면 늘 보인다
  assert.equal(isBasicItem(row('계란')), false);
});
