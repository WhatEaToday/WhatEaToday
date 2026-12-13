import { Link, useNavigate, useParams } from 'react-router';
import { useIngredients, useRecommendations, useUpdateIngredient } from '../api/hooks';
import { IngredientForm } from '../components/fridge/IngredientForm';
import { Page } from '../components/layout/Page';
import { ErrorState, IngredientPhoto, Loading } from '../components/ui';
import { daysUntil } from '../lib/expiry';
import { josa } from '../lib/fridge';
import { namesOf } from '../lib/ingredientKinds';
import styles from './Ingredient.module.css';

/** 재료 수정 (A5). 지우기는 내 냉장고 휴지통에서 (피그마 재료 수정엔 삭제 버튼이 없다) */
export default function IngredientEditPage() {
  const { id = '' } = useParams();
  const { data, isPending, isError, refetch } = useIngredients();
  const update = useUpdateIngredient();
  const navigate = useNavigate();
  const item = data?.find((i) => i.id === id);
  // 이 재료를 쓰는 추천 요리 하나 (바로 가능 먼저). 없거나 못 불러오면 칸을 안 보인다
  const recs = useRecommendations();
  // 이미 지난 재료에는 "상하기 전에"가 맞지 않아서 숨긴다 (#57 리뷰)
  const expired = item?.expiryDate ? daysUntil(item.expiryDate) < 0 : false;
  // 레시피가 "치즈"라고만 적었으면 추천의 have도 "치즈"라, 슬라이스치즈에서는 두 이름으로 찾는다
  const related = item && !expired
    ? [...(recs.data?.readyNow ?? []), ...(recs.data?.almost ?? [])].find((r) => namesOf(item.name).some((n) => r.have.includes(n)))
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
            {related.missing.length ? `✕ 재료 ${related.missing.length}개 부족해요` : '✓ 재료 다 있어요'}
          </span>
        </span>
        <svg className={styles.chevron} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m7.5 4 6 6-6 6" />
        </svg>
      </Link>
    </section>
  ) : null;

  return (
    <Page title="재료 수정" back small>
      <IngredientForm
        initial={{ quantity: item.quantity, unit: item.unit, storage: item.storage, expiryDate: item.expiryDate }}
        submitLabel="저장"
        saving={update.isPending}
        error={update.isError ? '저장하지 못했어요. 다시 눌러 주세요' : undefined}
        onSubmit={(input) => update.mutate({ id, input }, { onSuccess: () => navigate('/fridge', { replace: true }) })}
        after={relatedCard}
        edit
      >
        <div className={styles.summary}>
          <span className={`${styles.avatar} ${styles.big}`} aria-hidden>
            <IngredientPhoto name={item.name} />
          </span>
          {/* 유통기한·보관 위치는 아래 입력 칸에 이미 보여서 이름만 둔다 */}
          <h2 className={styles.summaryName}>{item.name}</h2>
        </div>
      </IngredientForm>

    </Page>
  );
}
