import type { IngredientInput, StorageType } from '@whateatoday/shared';
import { useState, type ReactNode } from 'react';
import { todayString } from '../../lib/expiry';
import { addDays, monthDay, STORAGE_ICON, STORAGES, shelfLabel } from '../../lib/fridge';
import { Button, ExpiryBadge } from '../ui';
import styles from './IngredientForm.module.css';

export type IngredientValues = Omit<IngredientInput, 'name'>;

const UNITS = ['개', 'g', 'ml', '모', '대', '봉지'];
const QUICK = [
  { label: '3일 뒤', days: 3 },
  { label: '1주 뒤', days: 7 },
  { label: '2주 뒤', days: 14 },
  { label: '한 달 뒤', days: 30 },
];

type Props = {
  initial: IngredientValues;
  submitLabel: string;
  saving: boolean;
  /** 저장 실패 안내 */
  error?: string;
  onSubmit: (values: IngredientValues) => void;
  /** 위쪽에 들어갈 것 (고른 재료 카드 등) */
  children?: ReactNode;
  /** 입력 칸 아래에 들어갈 것 (재료 수정의 추천 요리) */
  after?: ReactNode;
  /** 냉장 기준 보통 보관 일수. 있으면 냉장일 때 "보통 N일 보관해요" 안내 */
  shelfDays?: number | null;
};

/** 재료 추가·수정 공통 입력: 수량·단위, 보관 위치, 유통기한 (피그마 재료 추가 · 고른 뒤 / 재료 수정) */
export function IngredientForm({ initial, submitLabel, saving, error, onSubmit, children, after, shelfDays }: Props) {
  const [v, setV] = useState(initial);
  const today = todayString();
  const set = (patch: Partial<IngredientValues>) => setV((prev) => ({ ...prev, ...patch }));
  const units = UNITS.includes(v.unit) ? UNITS : [...UNITS, v.unit];
  const validQuantity = Number.isFinite(v.quantity) && v.quantity > 0;

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        if (validQuantity) onSubmit(v);
      }}
    >
      {children}

      <section className={styles.section}>
        <h2 className={styles.label}>수량</h2>
        <div className={styles.stepper}>
          <button type="button" aria-label="하나 빼기" disabled={v.quantity <= 1} onClick={() => set({ quantity: v.quantity - 1 })}>
            −
          </button>
          <label className={styles.qty}>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              aria-label="수량"
              value={Number.isFinite(v.quantity) ? v.quantity : ''}
              onChange={(e) => set({ quantity: e.target.valueAsNumber })}
            />
            <span>{v.unit}</span>
          </label>
          <button type="button" aria-label="하나 더하기" onClick={() => set({ quantity: (v.quantity || 0) + 1 })}>
            ＋
          </button>
        </div>
        {!validQuantity ? (
          <p className={styles.error} role="alert">
            0보다 큰 수를 적어 주세요
          </p>
        ) : null}
        <div className={styles.chips} role="group" aria-label="단위">
          {units.map((u) => (
            <button key={u} type="button" className={styles.chip} aria-pressed={v.unit === u} onClick={() => set({ unit: u })}>
              {u}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.label}>보관 위치</h2>
        <div className={styles.segmented} role="group" aria-label="보관 위치">
          {STORAGES.map((s) => (
            <button
              key={s.type}
              type="button"
              className={styles.seg}
              aria-pressed={v.storage === s.type}
              onClick={() =>
                set({
                  storage: s.type as StorageType,
                  // 냉장 기준 기본 날짜는 실온에선 너무 늦다. 사용자가 안 바꿨을 때만 '모름'으로
                  ...(s.type === 'ROOM' && shelfDays && v.expiryDate === initial.expiryDate ? { expiryDate: null } : {}),
                })
              }
            >
              <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={STORAGE_ICON[s.type]} />
              </svg>
              {s.label}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.labelRow}>
          <h2 className={styles.label}>유통기한</h2>
          {v.expiryDate ? (
            <span className={styles.dateNow}>
              {monthDay(v.expiryDate)}까지 <ExpiryBadge expiryDate={v.expiryDate} />
            </span>
          ) : (
            <span className={styles.dateNow}>모름</span>
          )}
        </div>
        {shelfDays && v.storage === 'FRIDGE' ? <p className={styles.hint}>냉장에서 보통 {shelfLabel(shelfDays)} 보관해요</p> : null}
        <div className={styles.chips}>
          {QUICK.map((q) => {
            const date = addDays(today, q.days);
            return (
              <button key={q.label} type="button" className={styles.chip} aria-pressed={v.expiryDate === date} onClick={() => set({ expiryDate: date })}>
                {q.label}
              </button>
            );
          })}
          <button type="button" className={styles.chip} aria-pressed={v.expiryDate === null} onClick={() => set({ expiryDate: null })}>
            모름
          </button>
          {/* 투명한 날짜 입력을 버튼 위에 겹쳐서, 누르면 휴대폰 기본 달력이 바로 뜬다 (showPicker 없는 옛 iOS도) */}
          <label className={`${styles.chip} ${styles.pick}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM4 10h16M8 3v4M16 3v4" />
            </svg>
            날짜 고르기
            <input
              type="date"
              className={styles.dateInput}
              aria-label="유통기한 날짜 고르기"
              value={v.expiryDate ?? ''}
              onChange={(e) => set({ expiryDate: e.target.value || null })}
            />
          </label>
        </div>
      </section>

      {after}

      <div className={styles.bottom}>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" title={submitLabel} block loading={saving} disabled={!validQuantity} />
      </div>
    </form>
  );
}
