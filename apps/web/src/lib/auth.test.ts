// 로그인·회원가입 입력 검사. 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isEmail } from './auth.ts';

test('이메일 모양: 앞뒤 공백은 괜찮고, @나 점이 없으면 틀림', () => {
  assert.equal(isEmail(' a@b.co '), true);
  assert.equal(isEmail('jeonghyun@email.com'), true);
  assert.equal(isEmail('jeonghyun@email'), false);
  assert.equal(isEmail('jeonghyun.email.com'), false);
  assert.equal(isEmail('a b@c.com'), false);
});
