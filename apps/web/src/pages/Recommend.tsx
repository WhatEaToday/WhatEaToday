import { useRecommendations } from '../api/hooks';
import { Page } from '../components/layout/Page';
import { RecipeRow } from '../components/recipe/RecipeRow';
import { ScreenEmpty, ScreenError, ScreenLoading } from '../components/state/ScreenState';
import styles from './Recommend.module.css';

// 추천 (F3). 모양은 피그마 페이지 2 홈의 "이것도 만들 수 있어요" 목록(70:84)을 따른다.
export default function RecommendPage() {
  const { data, isPending, isError, refetch } = useRecommendations();

  // 불러오는 중·오류도 Page 안에 넣어 제목이 깜빡이지 않게 한다
  if (isPending || isError) {
    return (
      <Page title="추천">
        {isPending ? (
          <ScreenLoading message="추천을 불러오는 중" />
        ) : (
          <ScreenError message="추천을 불러오지 못했어요" onRetry={() => refetch()} />
        )}
      </Page>
    );
  }

  const sections = [
    { title: '지금 만들 수 있어요', items: data.readyNow },
    // #78부터 almost는 부족한 것이 3개(주재료 2 + 양념 1)까지라 개수를 말하지 않는다 (#79)
    { title: '조금만 더 있으면 돼요', items: data.almost },
  ].filter((s) => s.items.length > 0);

  return (
    <Page title="추천">
      {sections.length === 0 ? (
        <ScreenEmpty icon="🍳" title="만들 수 있는 요리가 아직 없어요" description="내 냉장고에 재료를 더 추가해 보세요" />
      ) : (
        sections.map((section) => (
          <section key={section.title}>
            <h2 className={styles.head}>
              {section.title} <span className={styles.count}>{section.items.length}</span>
            </h2>
            <ul className={styles.list}>
              {section.items.map((item) => (
                <RecipeRow key={item.recipe.id} item={item} />
              ))}
            </ul>
          </section>
        ))
      )}
    </Page>
  );
}
