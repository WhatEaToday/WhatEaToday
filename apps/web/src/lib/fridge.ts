/** 내 냉장고 목록 정리 (화면 계산만, 서버와 무관) */
import type { Ingredient, StorageType } from '@whateatoday/shared';
import { daysUntil } from './expiry.ts';

export const STORAGES: { type: StorageType; label: string }[] = [
  { type: 'FRIDGE', label: '냉장' },
  { type: 'FREEZER', label: '냉동' },
  { type: 'ROOM', label: '실온' },
];

// 보관 위치 아이콘 (피그마 내 냉장고 화면)
export const STORAGE_ICON: Record<StorageType, string> = {
  FRIDGE: 'M5.6 2.25h6.8a1.5 1.5 0 0 1 1.5 1.5v10.5a1.5 1.5 0 0 1-1.5 1.5H5.6a1.5 1.5 0 0 1-1.5-1.5V3.75a1.5 1.5 0 0 1 1.5-1.5ZM4.1 7.5h9.8M6.75 4.5v1.1M6.75 9.75V12',
  FREEZER: 'M9 2.25v13.5M3.15 5.6l11.7 6.8M3.15 12.4l11.7-6.8',
  ROOM: 'M9 15l6-3V6L9 3 3 6v6l6 3ZM3 6l6 3M15 6 9 9M9 15V9',
};

/** 유통기한 빠른 순. 기한 없는 재료는 맨 뒤, 같으면 이름순 */
export function sortByExpiry(list: Ingredient[]): Ingredient[] {
  return [...list].sort((a, b) => {
    if (a.expiryDate !== b.expiryDate) {
      if (!a.expiryDate) return 1;
      if (!b.expiryDate) return -1;
      return a.expiryDate < b.expiryDate ? -1 : 1;
    }
    return a.name.localeCompare(b.name, 'ko');
  });
}

/** 곧 상하는 재료: 유통기한이 내일까지이거나 지난 것 (빠른 순). '곧'은 내일까지 (12-11 결정) */
export function expiringSoon(list: Ingredient[], today?: string): Ingredient[] {
  return sortByExpiry(list.filter((i) => i.expiryDate && daysUntil(i.expiryDate, today) <= 1));
}

/** 홈 '곧 상하는 재료' 표: 오늘 / 내일 / 상한 것 (피그마 홈 12-11) */
export function soonTable(list: Ingredient[], today?: string): { today: Ingredient[]; tomorrow: Ingredient[]; spoiled: Ingredient[] } {
  const soon = expiringSoon(list, today);
  const days = (i: Ingredient) => daysUntil(i.expiryDate!, today);
  return {
    today: soon.filter((i) => days(i) === 0),
    tomorrow: soon.filter((i) => days(i) === 1),
    spoiled: soon.filter((i) => days(i) < 0),
  };
}

/** '2026-12-05' → '12월 5일' */
export function monthDay(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일`;
}

/** 목록 아래 줄: '1대 · 12월 5일까지' 또는 '500g' */
export function ingredientDetail(i: Ingredient): string {
  const amount = `${i.quantity}${i.unit}`;
  return i.expiryDate ? `${amount} · ${monthDay(i.expiryDate)}까지` : amount;
}

/** '2026-12-04' + n일 → '2026-12-11' */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return next.toISOString().slice(0, 10);
}

/** 받침에 맞는 조사: josa('대파', '을', '를') → '를' */
export function josa(word: string, withFinal: string, withoutFinal: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return withoutFinal; // 한글이 아니면 받침 없는 쪽
  const final = code % 28;
  // ㄹ 받침(8) 뒤에는 '으로'가 아니라 '로': 마늘로, 쌀로 (#57 리뷰)
  if (final === 0 || (final === 8 && withFinal === '으로')) return withoutFinal;
  return withFinal;
}

/** 보통 보관 기간: 7 → '1주', 30 → '한 달', 5 → '5일' (재료 검색·고른 뒤 안내) */
export function shelfLabel(days: number): string {
  if (days % 30 === 0) return days === 30 ? '한 달' : `${days / 30}달`;
  if (days % 7 === 0) return `${days / 7}주`;
  return `${days}일`;
}
