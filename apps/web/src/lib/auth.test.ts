// 로그인·회원가입 입력 검사. 실행: npm test -w web
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isEmail, returnTo } from './auth.ts';

test('이메일 모양: 앞뒤 공백은 괜찮고, @나 점이 없으면 틀림', () => {
  assert.equal(isEmail(' a@b.co '), true);
  assert.equal(isEmail('jeonghyun@email.com'), true);
  assert.equal(isEmail('jeonghyun@email'), false);
  assert.equal(isEmail('jeonghyun.email.com'), false);
  assert.equal(isEmail('a b@c.com'), false);
});

test('돌아갈 주소: 앱 안 주소만, 바깥·빈 값·첫 화면·로그인은 홈', () => {
  assert.equal(returnTo({ from: '/recipe/3?x=1' }), '/recipe/3?x=1');
  assert.equal(returnTo(null), '/');
  assert.equal(returnTo({ from: '' }), '/');
  assert.equal(returnTo({ from: -1 }), '/');
  assert.equal(returnTo({ from: '//evil.com' }), '/');
  assert.equal(returnTo({ from: 'https://evil.com' }), '/');
  assert.equal(returnTo({ from: '/welcome' }), '/');
  assert.equal(returnTo({ from: '/login?x' }), '/');
  assert.equal(returnTo({ from: '/loginx' }), '/loginx');
  assert.equal(returnTo({ from: '/\\evil.com' }), '/');
  assert.equal(returnTo({ from: '/Welcome' }), '/');
});
