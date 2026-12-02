// 실행: npm test -w mobile
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { daysUntil, expiryLabel, expiryLevel, todayString } from './expiry.ts';

test('todayString은 기기 시간 기준 날짜 (UTC로 하루 밀리지 않음)', () => {
  // 한국 시간 새벽 1시여도 그날 날짜
  assert.equal(todayString(new Date(2026, 11, 2, 1, 0)), '2026-12-02');
});

test('daysUntil: 남은 날, 오늘, 지난 날, 달 넘김', () => {
  assert.equal(daysUntil('2026-12-05', '2026-12-02'), 3);
  assert.equal(daysUntil('2026-12-02', '2026-12-02'), 0);
  assert.equal(daysUntil('2026-11-30', '2026-12-02'), -2);
  assert.equal(daysUntil('2027-01-01', '2026-12-31'), 1);
});

test('expiryLevel 단계: 지남 / 0~1일 / 2~3일 / 4일 이상 / 없음', () => {
  const t = '2026-12-02';
  assert.equal(expiryLevel('2026-12-01', t), 'expired');
  assert.equal(expiryLevel('2026-12-02', t), 'soon');
  assert.equal(expiryLevel('2026-12-03', t), 'soon');
  assert.equal(expiryLevel('2026-12-04', t), 'warning');
  assert.equal(expiryLevel('2026-12-05', t), 'warning');
  assert.equal(expiryLevel('2026-12-06', t), 'ok');
  assert.equal(expiryLevel(null, t), 'none');
});

test('expiryLabel 글자', () => {
  const t = '2026-12-02';
  assert.equal(expiryLabel('2026-12-04', t), 'D-2');
  assert.equal(expiryLabel('2026-12-02', t), 'D-Day');
  assert.equal(expiryLabel('2026-11-30', t), '2일 지남');
  assert.equal(expiryLabel(null, t), '기한 없음');
});
