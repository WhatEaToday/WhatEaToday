import { BadRequestException } from '@nestjs/common';
import type { StorageType } from '@whateatoday/shared';

/** 검사를 통과한 재료 입력. 유통기한은 DB에 넣을 Date(UTC 자정)로 바꿔 둔다. */
export interface ParsedIngredientInput {
  name: string;
  quantity: number;
  unit: string;
  storage: StorageType;
  expiryDate: Date | null;
}

const STORAGES: StorageType[] = ['FRIDGE', 'FREEZER', 'ROOM'];

const bad = (message: string): never => {
  throw new BadRequestException(message);
};

/** 'YYYY-MM-DD'를 UTC 자정으로 읽는다. 2026-02-30처럼 달력에 없는 날짜는 거절한다. */
export function parseDate(value: string): Date {
  // 연도를 2000~2100으로 묶는다: 0000년은 JS는 받지만 PostgreSQL DATE에는 없어 500이 난다
  const ok = /^(20\d{2}|2100)-\d{2}-\d{2}$/.test(value);
  const date = new Date(`${value}T00:00:00.000Z`);
  // new Date는 2026-02-30을 3월 2일로 넘겨 버려서, 되돌린 문자열이 같은지 확인한다
  if (!ok || Number.isNaN(date.getTime()) || toDateString(date) !== value) {
    bad('유통기한은 2026-12-05처럼 실제 날짜로 보내 주세요');
  }
  return date;
}

/** DB의 날짜(UTC 자정)를 'YYYY-MM-DD'로. 로컬 시간 함수(getDate 등)를 쓰면 하루 밀릴 수 있다. */
export const toDateString = (date: Date) => date.toISOString().slice(0, 10);

// subject는 조사까지 붙여 받는다 (이름은·단위는): 화면에 그대로 보이는 문구라 "은(는)"을 쓰지 않는다
const text = (value: unknown, subject: string, max: number) => {
  const s = typeof value === 'string' ? value.trim() : '';
  if (s.length === 0 || s.length > max)
    bad(`${subject} 1~${max}자로 적어 주세요`);
  return s;
};

/**
 * 재료 추가(POST)·수정(PATCH) 요청 본문을 검사한다.
 * partial이면 보낸 칸만 결과에 담는다. 보내지 않은 칸(undefined)과 지우라는 칸(expiryDate: null)을 구분한다.
 */
export function parseIngredientInput(
  body: unknown,
  { partial = false }: { partial?: boolean } = {},
): Partial<ParsedIngredientInput> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return bad('요청 본문이 비어 있습니다');
  }
  const input = body as Record<string, unknown>;
  const has = (key: string) => input[key] !== undefined || !partial;
  const out: Partial<ParsedIngredientInput> = {};

  if (has('name')) out.name = text(input.name, '이름은', 50);
  if (has('quantity')) {
    const q = input.quantity;
    if (typeof q !== 'number' || !Number.isFinite(q) || q <= 0 || q > 10000) {
      bad('수량은 0보다 크고 10000 이하인 숫자로 적어 주세요');
    }
    out.quantity = q as number;
  }
  if (has('unit')) out.unit = text(input.unit, '단위는', 10);
  if (has('storage')) {
    if (!STORAGES.includes(input.storage as StorageType)) {
      bad('보관 위치는 냉장·냉동·실온 중에서 골라 주세요');
    }
    out.storage = input.storage as StorageType;
  }
  if (has('expiryDate')) {
    const e = input.expiryDate;
    if (e === undefined) bad('유통기한을 보내 주세요 (모르면 null)');
    out.expiryDate =
      e === null
        ? null
        : typeof e === 'string'
          ? parseDate(e)
          : bad('유통기한은 문자열이나 null입니다');
  }

  if (partial && Object.keys(out).length === 0) bad('바꿀 내용이 없습니다');
  return out;
}
