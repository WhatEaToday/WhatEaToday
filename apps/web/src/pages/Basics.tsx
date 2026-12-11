import { useState } from 'react';
import { useAddIngredient, useDeleteIngredient, useIngredients } from '../api/hooks';
import { Page } from '../components/layout/Page';
import { ErrorState, Loading } from '../components/ui';
import { BASIC_CHOICES, basicInput, isBasicItem } from '../lib/basicIngredients';
import styles from './Ingredient.module.css';

/**
 * 기본재료 (내 냉장고 > 냉장 줄 오른쪽 '기본재료', 12-11 정현 결정)
 * 소금·고추장 같은 양념을 눌러서 넣고 ✕로 뺀다. 수량·유통기한 없이 1줄로 저장하고, 추천은 있는 걸로 센다
 */
export default function BasicsPage() {
  const { data, isPending, refetch } = useIngredients();
  const add = useAddIngredient();
  const remove = useDeleteIngredient();
  const [q, setQ] = useState('');
  const busy = add.isPending || remove.isPending;

  if (isPending) return <Page title="기본재료" back small><Loading /></Page>;
  if (!data) return <Page title="기본재료" back small><ErrorState onRetry={() => refetch()} /></Page>;

  // 물은 늘 있다고 보니(#83) 보여 주지 않는다. #70 때 가입한 사용자는 물 줄이 남아 있다
  const mine = data.filter((i) => isBasicItem(i) && i.name !== '물');
  const have = new Set(mine.map((i) => i.name));
  const query = q.trim();
  const rest = BASIC_CHOICES.filter((n) => !have.has(n) && n.includes(query));

  return (
    <Page title="기본재료" back small>
      <p className={styles.muted}>집에 있는 양념을 골라 주세요. 추천할 때 있는 걸로 봐요</p>

      <h2 className={styles.sectionLabel}>가지고 있어요 {mine.length}</h2>
      {mine.length === 0 ? (
        <p className={styles.muted}>아직 고른 기본재료가 없어요</p>
      ) : (
        <div className={styles.chips}>
          {mine.map((i) => (
            <button
              key={i.id}
              type="button"
              className={`${styles.chip} ${styles.chipOn}`}
              aria-label={`${i.name} 빼기`}
              disabled={busy}
              onClick={() => remove.mutate(i.id)}
            >
              {i.name} ✕
            </button>
          ))}
        </div>
      )}

      <h2 className={styles.sectionLabel}>더 넣기</h2>
      <div className={styles.search}>
        <svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM18.3 18.3l-3.8-3.8" />
        </svg>
        <input type="search" placeholder="양념 이름을 적어 주세요" aria-label="양념 이름" value={q} onChange={(e) => setQ(e.target.value)} />
        {q ? (
          <button type="button" className={styles.clear} aria-label="지우기" onClick={() => setQ('')}>
            ×
          </button>
        ) : null}
      </div>
      {rest.length === 0 ? (
        <p className={`${styles.muted} ${styles.gap}`}>{query ? `‘${query}’은 기본재료 목록에 없어요. 재료 추가에서 넣어 주세요` : '모두 넣었어요'}</p>
      ) : (
        <div className={`${styles.chips} ${styles.gap}`}>
          {rest.map((n) => (
            <button key={n} type="button" className={styles.chip} disabled={busy} onClick={() => add.mutate(basicInput(n))}>
              ＋ {n}
            </button>
          ))}
        </div>
      )}
      {add.isError || remove.isError ? (
        <p className={`${styles.muted} ${styles.gap}`} role="alert">
          저장하지 못했어요. 다시 눌러 주세요
        </p>
      ) : null}
    </Page>
  );
}
