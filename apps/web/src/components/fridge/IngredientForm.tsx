import type { IngredientInput, StorageType } from '@whateatoday/shared';
import { useState, type ReactNode } from 'react';
import { todayString } from '../../lib/expiry';
import { addDays, monthDay, STORAGE_ICON, STORAGES } from '../../lib/fridge';
import { Button, ExpiryBadge, Segmented } from '../ui';
import styles from './IngredientForm.module.css';

export type IngredientValues = Omit<IngredientInput, 'name'>;

const UNITS = ['개', 'g', 'ml', '모', '대', '봉지'];
// 유통기한 빠른 고르기 (피그마 12-11: '뒤'는 뺐다)
const QUICK = [
  { label: '3일', days: 3 },
  { label: '1주', days: 7 },
  { label: '2주', days: 14 },
  { label: '한 달', days: 30 },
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
  /** 냉장 기준 보통 보관 일수 (실온으로 바꾸면 기본 날짜를 비우는 데 쓴다) */
  shelfDays?: number | null;
  /** 재료 수정: 보관 위치를 수량보다 위에 (피그마 재료 수정) */
  edit?: boolean;
};

/** 재료 추가·수정 공통 입력: 수량·단위, 보관 위치, 유통기한 (피그마 재료 추가 · 고른 뒤 / 재료 수정) */
export function IngredientForm({ initial, submitLabel, saving, error, onSubmit, children, after, shelfDays, edit }: Props) {
  const [v, setV] = useState(initial);
  const today = todayString();
  const set = (patch: Partial<IngredientValues>) => setV((prev) => ({ ...prev, ...patch }));
  const units = UNITS.includes(v.unit) ? UNITS : [...UNITS, v.unit];
  const validQuantity = Number.isFinite(v.quantity) && v.quantity > 0;

  const storage = (
    <section className={styles.section}>
      <h2 className={styles.label}>보관 위치</h2>
      <Segmented
        label="보관 위치"
        value={v.storage}
        onChange={(type: StorageType) =>
          set({
            storage: type,
            // 냉장 기준 기본 날짜는 실온에선 너무 늦다. 사용자가 안 바꿨을 때만 '모름'으로
            ...(type === 'ROOM' && shelfDays && v.expiryDate === initial.expiryDate ? { expiryDate: null } : {}),
          })
        }
        options={STORAGES.map((s) => ({
          value: s.type,
          label: (
            <>
              <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={STORAGE_ICON[s.type]} />
              </svg>
              {s.label}
            </>
          ),
        }))}
      />
    </section>
  );

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        if (validQuantity) onSubmit(v);
      }}
    >
      {children}

      {edit ? storage : null}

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
        {/* 단위는 재료 수정에서만 (피그마 재료 추가엔 없다. 추가할 땐 재료의 기본 단위) */}
        {edit ? (
          <div className={styles.under}>
            <Segmented label="단위" value={v.unit} onChange={(unit) => set({ unit })} options={units.map((u) => ({ value: u, label: u }))} />
          </div>
        ) : null}
      </section>

      {edit ? null : storage}

      <section className={styles.section}>
        <div className={styles.labelRow}>
          <h2 className={styles.label}>유통기한</h2>
          {/* 지금 날짜는 재료 수정에서만 (피그마 재료 추가엔 없다) */}
          {edit ? (
            <span className={styles.dateNow}>
              {v.expiryDate ? (
                <>
                  {monthDay(v.expiryDate)}까지 <ExpiryBadge expiryDate={v.expiryDate} />
                </>
              ) : (
                '기한 없음'
              )}
            </span>
          ) : null}
        </div>
        <Segmented
          label="유통기한"
          value={v.expiryDate === null ? 'none' : (QUICK.find((q) => addDays(today, q.days) === v.expiryDate)?.label ?? undefined)}
          onChange={(key) => set({ expiryDate: key === 'none' ? null : addDays(today, QUICK.find((q) => q.label === key)!.days) })}
          options={[...QUICK.map((q) => ({ value: q.label, label: q.label })), { value: 'none', label: '모름' }]}
        />
        {/* 투명한 날짜 입력을 글자 위에 겹쳐서, 누르면 휴대폰 기본 달력이 바로 뜬다 (showPicker 없는 옛 iOS도) */}
        <label className={styles.pick}>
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
