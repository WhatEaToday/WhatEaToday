/**
 * 유통기한까지 남은 날짜 계산 (화면 표시용).
 * 날짜는 '2026-12-05' 문자열로 오가므로, 시간대 때문에 하루 밀리지 않게 기기 시간 기준 "날짜"끼리 비교한다.
 */

/** 기기 시간 기준 오늘을 '2026-12-05' 형식으로 */
export function todayString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** '2026-12-05' → 오늘부터 며칠 남았는지. 지났으면 음수, 오늘이면 0 */
export function daysUntil(date: string, today: string = todayString()): number {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(date) - toUtc(today)) / 86_400_000);
}

export type ExpiryLevel = 'expired' | 'soon' | 'warning' | 'ok' | 'none';

/**
 * 배지 색 단계
 * - expired: 지남 / soon: 0~1일 / warning: 2~3일 / ok: 4일 이상 / none: 기한 없음
 */
export function expiryLevel(date: string | null, today?: string): ExpiryLevel {
  if (!date) return 'none';
  const days = daysUntil(date, today);
  if (days < 0) return 'expired';
  if (days <= 1) return 'soon';
  if (days <= 3) return 'warning';
  return 'ok';
}

/** 배지 글자: D-3, D-Day, 2일 지남, 기한 없음 */
export function expiryLabel(date: string | null, today?: string): string {
  if (!date) return '기한 없음';
  const days = daysUntil(date, today);
  if (days < 0) return `${-days}일 지남`;
  if (days === 0) return 'D-Day';
  return `D-${days}`;
}
