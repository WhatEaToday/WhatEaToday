import type { IngredientInput, StorageType } from '@whateatoday/shared';
import { useRef, useState, type ReactNode } from 'react';
import { todayString } from '../../lib/expiry';
import { addDays, monthDay, STORAGES } from '../../lib/fridge';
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
};

/** 재료 추가·수정 공통 입력: 수량·단위, 보관 위치, 유통기한 (피그마 재료 추가 · 고른 뒤 / 재료 수정) */
export function IngredientForm({ initial, submitLabel, saving, error, onSubmit, children }: Props) {
  const [v, setV] = useState(initial);
  const dateRef = useRef<HTMLInputElement>(null);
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
              onClick={() => set({ storage: s.type as StorageType })}
            >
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
          <button type="button" className={`${styles.chip} ${styles.pick}`} onClick={() => dateRef.current?.showPicker?.()}>
            📅 날짜 고르기
          </button>
          {/* 휴대폰 기본 달력을 띄우기 위한 숨은 날짜 입력 */}
          <input
            ref={dateRef}
            type="date"
            className={styles.hiddenDate}
            tabIndex={-1}
            aria-hidden
            value={v.expiryDate ?? ''}
            onChange={(e) => set({ expiryDate: e.target.value || null })}
          />
        </div>
      </section>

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
