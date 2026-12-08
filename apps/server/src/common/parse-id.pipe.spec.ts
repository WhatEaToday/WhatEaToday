import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ParseIdPipe } from './parse-id.pipe.js';

describe('ParseIdPipe', () => {
  const pipe = new ParseIdPipe();

  it.each([
    ['1', 1],
    ['12', 12],
    ['2147483647', 2147483647],
  ])('%s → %d', (input, expected) => {
    expect(pipe.transform(input)).toBe(expected);
  });

  it.each([
    'abc',
    '0',
    '-1',
    '01',
    '1.5',
    '1e3',
    ' 1',
    '',
    '2147483648',
    '99999999999',
    '00000000-0000-4000-8000-000000000000',
  ])('%j는 400', (input) => {
    expect(() => pipe.transform(input)).toThrow(BadRequestException);
  });
});
