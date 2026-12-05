import type { Recommendation } from '@whateatoday/shared';
import { Link } from 'react-router';
import { useRecommendations } from '../api/hooks';
import checkIcon from '../assets/icons/check.svg';
import chevronIcon from '../assets/icons/chevron.svg';
import { Page } from '../components/layout/Page';
import { Badge, EmptyState, ErrorState, Loading } from '../components/ui';
import styles from './Recommend.module.css';

// 추천 (F3). 모양은 피그마 페이지 2 홈의 "이것도 만들 수 있어요" 목록(70:84)을 따른다.
export default function RecommendPage() {
  const { data, isPending, isError, refetch } = useRecommendations();

  // 불러오는 중·오류도 Page 안에 넣어 제목이 깜빡이지 않게 한다
  if (isPending || isError) {
    return (
      <Page title="추천">
        {isPending ? (
          <Loading message="추천을 불러오는 중" />
        ) : (
          <ErrorState message="추천을 불러오지 못했어요" onRetry={() => refetch()} />
        )}
      </Page>
    );
  }

  const sections = [
    { title: '지금 만들 수 있어요', items: data.readyNow },
    { title: '1~2개만 더 있으면 돼요', items: data.almost },
  ].filter((s) => s.items.length > 0);

  return (
    <Page title="추천">
      {sections.length === 0 ? (
        <EmptyState icon="🍳" title="만들 수 있는 요리가 아직 없어요" description="내 냉장고에 재료를 더 추가해 보세요" />
      ) : (
        sections.map((section) => (
          <section key={section.title}>
            <h2 className={styles.head}>
              {section.title} <span className={styles.count}>{section.items.length}</span>
            </h2>
            <ul className={styles.list}>
              {section.items.map((item) => (
                <RecommendRow key={item.recipe.id} item={item} />
              ))}
            </ul>
          </section>
        ))
      )}
    </Page>
  );
}

function RecommendRow({ item }: { item: Recommendation }) {
  const { id, title, imageUrl } = item.recipe;
  return (
    <li>
      <Link className={styles.row} to={`/recipe/${id}`}>
        {imageUrl ? (
          <img className={styles.dish} src={imageUrl} alt="" />
        ) : (
          <span className={styles.dish} aria-hidden>
            {title[0]}
          </span>
        )}
        <span className={styles.text}>
          <span className={styles.titleRow}>
            <span className={styles.title}>{title}</span>
            {item.usesExpiringSoon ? <Badge tone="warning">유통기한 임박 재료</Badge> : null}
          </span>
          <span className={styles.meta}>
            {item.missing.length === 0 ? (
              <span className={styles.ready}>
                <img src={checkIcon} alt="" width={14} height={14} />
                재료 다 있어요
              </span>
            ) : (
              <span className={styles.missing}>{item.missing.join('·')} 없음</span>
            )}
          </span>
        </span>
        <img src={chevronIcon} alt="" width={20} height={20} />
      </Link>
    </li>
  );
}
