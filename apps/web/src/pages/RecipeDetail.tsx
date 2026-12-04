import { useParams } from 'react-router';
import { useAddMissingToShopping, useIngredients, useRecipe } from '../api/hooks';
import { Page } from '../components/layout/Page';
import { Badge, Button, ErrorState, Loading } from '../components/ui';
import styles from './RecipeDetail.module.css';

// 레시피 상세 (F4): 재료 있음/없음, 부족한 재료 장보기에 담기, 조리 순서
export default function RecipeDetailPage() {
  const { id = '' } = useParams();
  const recipe = useRecipe(id);
  const fridge = useIngredients();
  const addMissing = useAddMissingToShopping();

  if (recipe.isPending || fridge.isPending) return <Loading message="레시피를 불러오는 중" />;
  if (recipe.isError || fridge.isError) {
    return (
      <Page title="레시피" back>
        <ErrorState
          message="레시피를 불러오지 못했어요"
          description="없는 레시피일 수 있어요. 목록에서 다시 골라 주세요"
          onRetry={() => {
            recipe.refetch();
            fridge.refetch();
          }}
        />
      </Page>
    );
  }

  // ponytail: 이름으로 냉장고와 비교. 서버 상세 API(B8)가 재료마다 have를 주면 그걸 쓴다.
  const owned = new Set(fridge.data.map((i) => i.name));
  const { title, imageUrl, ingredients, steps } = recipe.data;
  const missingCount = ingredients.filter((i) => !owned.has(i.name)).length;

  return (
    <Page title={title} back>
      {imageUrl ? <img className={styles.image} src={imageUrl} alt={title} /> : null}

      <h2 className={styles.sectionTitle}>재료</h2>
      <ul className={styles.list}>
        {ingredients.map((item) => {
          const have = owned.has(item.name);
          return (
            <li key={item.name} className={styles.row}>
              <Badge tone={have ? 'success' : 'danger'}>{have ? '있음' : '없음'}</Badge>
              <span className={styles.name}>{item.name}</span>
              <span className={styles.amount}>{item.amount}</span>
            </li>
          );
        })}
      </ul>

      <div className={styles.action}>
        <Button
          title={missingCount === 0 ? '재료가 다 있어요' : `부족한 재료 ${missingCount}개 장보기에 담기`}
          variant="outline"
          block
          disabled={missingCount === 0}
          loading={addMissing.isPending}
          onClick={() => addMissing.mutate(id)}
        />
        {addMissing.isSuccess ? (
          <p className={styles.caption} role="status">
            {addMissing.data.length > 0
              ? `장보기에 ${addMissing.data.map((i) => i.name).join(', ')}을(를) 담았어요`
              : '이미 장보기에 담겨 있어요'}
          </p>
        ) : null}
        {addMissing.isError ? (
          <p className={`${styles.caption} ${styles.error}`} role="alert">
            장보기에 담지 못했어요. 다시 눌러 주세요
          </p>
        ) : null}
      </div>

      <h2 className={styles.sectionTitle}>조리 순서</h2>
      <ol className={styles.list}>
        {steps.map((step, i) => (
          <li key={i} className={styles.step}>
            <span className={styles.stepNo}>{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </Page>
  );
}
