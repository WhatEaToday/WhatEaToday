import { useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDeleteIngredient, useIngredients, useRecommendations, useUpdateIngredient } from '../api/hooks';
import { IngredientForm } from '../components/fridge/IngredientForm';
import { Page } from '../components/layout/Page';
import { Button, ErrorState, Loading } from '../components/ui';
import { daysUntil } from '../lib/expiry';
import { josa } from '../lib/fridge';
import styles from './Ingredient.module.css';

/** 재료 수정·삭제 (A5) */
export default function IngredientEditPage() {
  const { id = '' } = useParams();
  const { data, isPending, isError, refetch } = useIngredients();
  const update = useUpdateIngredient();
  const remove = useDeleteIngredient();
  const sheet = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const item = data?.find((i) => i.id === id);
  // 이 재료를 쓰는 추천 요리 하나 (바로 가능 먼저). 없거나 못 불러오면 칸을 안 보인다
  const recs = useRecommendations();
  // 이미 지난 재료에는 "상하기 전에"가 맞지 않아서 숨긴다 (#57 리뷰)
  const expired = item?.expiryDate ? daysUntil(item.expiryDate) < 0 : false;
  const related = item && !expired
    ? [...(recs.data?.readyNow ?? []), ...(recs.data?.almost ?? [])].find((r) => r.have.includes(item.name))
    : undefined;

  if (isPending) return <Loading />;
  if (isError) {
    return (
      <Page title="재료 수정" back small>
        <ErrorState message="재료를 불러오지 못했어요" description="인터넷 연결을 확인하고 다시 시도해 주세요" onRetry={() => refetch()} />
      </Page>
    );
  }
  if (!item) {
    return (
      <Page title="재료 수정" back small>
        <ErrorState message="재료를 찾을 수 없어요" description="이미 지웠을 수 있어요. 냉장고에서 다시 골라 주세요" />
      </Page>
    );
  }

  // 피그마: 유통기한 아래 "○○이 상하기 전에" 추천 요리 하나
  const relatedCard = related ? (
    <section className={styles.related}>
      <div className={styles.relatedHead}>
        <h2 className={styles.relatedTitle}>
          {item.name}
          {josa(item.name, '이', '가')} 상하기 전에
        </h2>
        <Link to="/recommend" className={styles.relatedMore}>
          추천 더 보기
        </Link>
      </div>
      <Link to={`/recipe/${related.recipe.id}`} className={styles.relatedCard}>
        {related.recipe.imageUrl ? (
          <img className={styles.relatedPhoto} src={related.recipe.imageUrl} alt="" />
        ) : (
          <span className={styles.relatedPhoto} aria-hidden>
            {related.recipe.title[0]}
          </span>
        )}
        <span className={styles.relatedText}>
          <span className={styles.relatedName}>{related.recipe.title}</span>
          <span className={related.missing.length ? styles.relatedMissing : styles.relatedReady}>
            {related.missing.length ? `${related.missing.join(', ')}만 있으면 돼요` : '✓ 재료 다 있어요'}
          </span>
        </span>
        <svg className={styles.chevron} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m7.5 4 6 6-6 6" />
        </svg>
      </Link>
    </section>
  ) : null;

  return (
    <Page
      title="재료 수정"
      back
      small
      right={
        <button type="button" className={styles.trash} aria-label={`${item.name} 지우기`} onClick={() => {
            sheet.current?.showModal();
            // 열리면 '취소'에 포커스: Enter 한 번에 지워지지 않게
            sheet.current?.querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
          }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />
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
        after={relatedCard}
      >
        <div className={styles.summary}>
          <span className={`${styles.avatar} ${styles.big}`} aria-hidden>
            {item.name.slice(0, 1)}
          </span>
          {/* 유통기한·보관 위치는 아래 입력 칸에 이미 보여서 이름만 둔다 */}
          <h2 className={styles.summaryName}>{item.name}</h2>
        </div>
      </IngredientForm>

      {/* 기본 <dialog>: Esc로 닫히고, 열리면 포커스가 안으로 들어간다. 바깥(어두운 곳)을 눌러도 닫힌다 */}
      <dialog
        ref={sheet}
        className={styles.sheet}
        aria-labelledby="delete-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) sheet.current?.close();
        }}
      >
        <div className={styles.sheetBody}>
          <span className={styles.handle} aria-hidden />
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
            <Button title="취소" variant="ghost" block data-cancel onClick={() => sheet.current?.close()} />
          </div>
        </div>
      </dialog>
    </Page>
  );
}
