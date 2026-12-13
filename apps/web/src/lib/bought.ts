/** 장보기에서 산 재료를 냉장고에 넣을 때 미리 채우는 값 (화면 계산만, 서버와 무관) */
import type { IngredientInput, IngredientMaster } from '@whateatoday/shared';
import { basicInput, isBasicIngredient } from './basicIngredients.ts';
import { addDays } from './fridge.ts';

/** 표준 이름이나 별칭이 똑같은 재료의 보통 보관 일수. 모르면 null */
export const shelfDaysOf = (name: string, masters: IngredientMaster[] = []): number | null =>
  masters.find((m) => m.name === name || m.aliases.includes(name))?.shelfDays ?? null;

/** 재료 추가 화면과 같은 기본값: 장보기에서 고른 개수(없으면 1개) · 냉장 · 오늘 + 보통 보관 일수. 소금 같은 기본재료는 기본재료 화면에서 넣은 것과 같게 */
export function boughtInput(name: string, shelfDays: number | null, today: string, quantity = 1): IngredientInput {
  if (isBasicIngredient(name)) return basicInput(name);
  return { name, quantity, unit: '개', storage: 'FRIDGE', expiryDate: shelfDays ? addDays(today, shelfDays) : null };
}
