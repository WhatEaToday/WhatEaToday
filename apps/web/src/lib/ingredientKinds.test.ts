// 종류가 있는 재료(버섯·치즈 등) 확인. 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GENERIC_KINDS } from '../../../server/src/ingredient-masters/generic.ts';
import { INGREDIENT_KINDS, namesOf } from './ingredientKinds.ts';

test('서버의 종류 목록과 같다 (한쪽만 고치면 여기서 잡는다)', () => {
  assert.deepEqual([...INGREDIENT_KINDS], [...GENERIC_KINDS]);
});

test('종류는 종류를 안 적은 이름도 함께, 반대는 아니다', () => {
  assert.deepEqual(namesOf('팽이버섯'), ['팽이버섯', '버섯']);
  assert.deepEqual(namesOf('버섯'), ['버섯']);
  assert.deepEqual(namesOf('계란'), ['계란']);
});
