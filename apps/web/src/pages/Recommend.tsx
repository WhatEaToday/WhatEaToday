import type { Recommendation } from '@whateatoday/shared';
import { useNavigate } from 'react-router';
import { useRecommendations } from '../api/hooks';
import { Page } from '../components/layout/Page';
import { ErrorState, Loading } from '../components/ui';
import styles from './Recommend.module.css';

// 프론트 B의 추천 화면(#10)을 웹으로 옮긴 것. 동작은 같고, 모양은 피그마에 맞춰 바꾼다.
export default function RecommendPage() {
  const { data, isPending, isError, refetch } = useRecommendations();

  if (isPending) return <Loading message="추천을 불러오는 중" />;
  if (isError) return <ErrorState message="추천을 불러오지 못했어요" onRetry={() => refetch()} />;

  const sections = [
    { title: '지금 만들 수 있어요', items: data.readyNow },
    { title: '1~2개만 더 있으면 돼요', items: data.almost },
  ].filter((s) => s.items.length > 0);

  return (
    <Page title="추천">
      {sections.length === 0 ? (
        <div className={styles.empty}>
          <p>만들 수 있는 요리가 아직 없어요</p>
          <p className={styles.caption}>내 냉장고에 재료를 더 추가해 보세요</p>
        </div>
      ) : (
        sections.map((section) => (
          <section key={section.title}>
            <h2 className={styles.sectionTitle}>{section.title}</h2>
            <div className={styles.list}>
              {section.items.map((item) => (
                <RecommendCard key={item.recipe.id} item={item} />
              ))}
            </div>
          </section>
        ))
      )}
    </Page>
  );
}

function RecommendCard({ item }: { item: Recommendation }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className={styles.card}
      onClick={() => navigate(`/recipe/${item.recipe.id}`)}
      aria-label={`${item.recipe.title} 레시피 보기`}
    >
      <div className={styles.cardHeader}>
        <span className={styles.cardTitle}>{item.recipe.title}</span>
        {item.usesExpiringSoon && <span className={styles.badge}>유통기한 임박 재료</span>}
      </div>
      <span className={styles.caption}>
        <span className={styles.have}>있음 </span>
        {item.have.join(', ') || '없음'}
      </span>
      {item.missing.length > 0 && (
        <span className={styles.caption}>
          <span className={styles.missing}>부족 </span>
          {item.missing.join(', ')}
        </span>
      )}
    </button>
  );
}
