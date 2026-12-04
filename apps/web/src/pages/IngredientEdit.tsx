import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useDeleteIngredient, useIngredients, useUpdateIngredient } from '../api/hooks';
import { IngredientForm } from '../components/fridge/IngredientForm';
import { Page } from '../components/layout/Page';
import { Button, ErrorState, ExpiryBadge, Loading } from '../components/ui';
import { josa, monthDay, STORAGES } from '../lib/fridge';
import styles from './Ingredient.module.css';

/** 재료 수정·삭제 (A5) */
export default function IngredientEditPage() {
  const { id = '' } = useParams();
  const { data, isPending, refetch } = useIngredients();
  const update = useUpdateIngredient();
  const remove = useDeleteIngredient();
  const [confirm, setConfirm] = useState(false);
  const navigate = useNavigate();
  const item = data?.find((i) => i.id === id);

  if (isPending) return <Loading />;
  if (!item) {
    return (
      <Page title="재료 수정" back small>
        <ErrorState message="재료를 찾을 수 없어요" description="이미 지웠을 수 있어요. 냉장고에서 다시 골라 주세요" onRetry={() => refetch()} />
      </Page>
    );
  }

  const storage = STORAGES.find((s) => s.type === item.storage)?.label;

  return (
    <Page
      title="재료 수정"
      back
      small
      right={
        <button type="button" className={styles.trash} aria-label={`${item.name} 지우기`} onClick={() => setConfirm(true)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
          </svg>
        </button>
      }
    >
      <IngredientForm
        initial={{ quantity: item.quantity, unit: item.unit, storage: item.storage, expiryDate: item.expiryDate }}
        submitLabel="저장"
        saving={update.isPending}
        error={update.isError ? '저장하지 못했어요. 다시 눌러 주세요' : undefined}
        onSubmit={(input) => update.mutate({ id, input }, { onSuccess: () => navigate('/fridge', { replace: true }) })}
      >
        <div className={styles.summary}>
          <span className={`${styles.avatar} ${styles.big}`} aria-hidden>
            {item.name.slice(0, 1)}
          </span>
          <h2 className={styles.summaryName}>{item.name}</h2>
          <p className={styles.summaryMeta}>
            <ExpiryBadge expiryDate={item.expiryDate} />
            {item.expiryDate ? `${monthDay(item.expiryDate)}까지 · ` : ''}
            {storage}
          </p>
        </div>
      </IngredientForm>

      {confirm ? (
        <div className={styles.scrim} onClick={() => setConfirm(false)}>
          <div
            className={styles.sheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-title" className={styles.sheetTitle}>
              {item.name}
              {josa(item.name, '을', '를')} 지울까요?
            </h2>
            <p className={styles.muted}>지우면 되돌릴 수 없어요.</p>
            {remove.isError ? (
              <p className={styles.errorText} role="alert">
                지우지 못했어요. 다시 눌러 주세요
              </p>
            ) : null}
            <div className={styles.sheetActions}>
              <Button
                title="삭제"
                variant="danger"
                block
                loading={remove.isPending}
                onClick={() => remove.mutate(id, { onSuccess: () => navigate('/fridge', { replace: true }) })}
              />
              <Button title="취소" variant="ghost" block onClick={() => setConfirm(false)} />
            </div>
          </div>
        </div>
      ) : null}
    </Page>
  );
}
