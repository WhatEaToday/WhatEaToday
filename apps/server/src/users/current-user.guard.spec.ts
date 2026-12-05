import { UnauthorizedException } from '@nestjs/common';
import { readUserIdHeader, requireUserId } from './current-user.guard.js';

describe('requireUserId', () => {
  it('가드가 넣어 둔 사용자 ID를 꺼낸다', () => {
    expect(requireUserId({ userId: 'abc' })).toBe('abc');
  });

  it('없으면 401 (undefined를 Prisma where에 넘기면 조건이 사라져 남의 데이터까지 잡힌다)', () => {
    expect(() => requireUserId({})).toThrow(UnauthorizedException);
  });
});

describe('readUserIdHeader', () => {
  const id = '3f2b8c1e-9a4d-4b6e-8f10-2c3d4e5f6a7b';

  it('UUID 하나면 그대로', () => {
    expect(readUserIdHeader(id)).toBe(id);
  });

  it('헤더가 없거나 UUID가 아니면 null', () => {
    expect(readUserIdHeader(undefined)).toBeNull();
    expect(readUserIdHeader('demo-user')).toBeNull();
    expect(readUserIdHeader('')).toBeNull();
  });

  it('대문자 UUID는 소문자로 바꾼다 (DB에는 소문자로 저장됨)', () => {
    expect(readUserIdHeader(id.toUpperCase())).toBe(id);
  });

  it('헤더가 두 번 와서 배열이면 null (서버가 죽지 않게)', () => {
    expect(readUserIdHeader([id, id])).toBeNull();
  });
});
