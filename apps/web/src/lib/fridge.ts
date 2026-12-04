/** 내 냉장고 목록 정리 (화면 계산만, 서버와 무관) */
import type { Ingredient, StorageType } from '@whateatoday/shared';
import { daysUntil } from './expiry.ts';

export const STORAGES: { type: StorageType; label: string }[] = [
  { type: 'FRIDGE', label: '냉장' },
  { type: 'FREEZER', label: '냉동' },
  { type: 'ROOM', label: '실온' },
];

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

/** 유통기한이 3일 안에 끝나거나 지난 재료 (빠른 순) */
export function expiringSoon(list: Ingredient[], today?: string): Ingredient[] {
  return sortByExpiry(list.filter((i) => i.expiryDate && daysUntil(i.expiryDate, today) <= 3));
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
