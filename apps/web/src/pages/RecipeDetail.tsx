import { useParams } from 'react-router';
import { useAddMissingToShopping, useIngredients, useRecipe } from '../api/hooks';
import checkIcon from '../assets/icons/check.svg';
import { Page } from '../components/layout/Page';
import { Badge, Button, ErrorState, Loading } from '../components/ui';
import { isBasicIngredient } from '../lib/basicIngredients';
import styles from './RecipeDetail.module.css';

// 레시피 상세 (F4). 모양은 피그마 페이지 2 재료 수정(71:195)의 요약·아래 고정 버튼, 내 냉장고 목록 줄(70:175)을 따른다.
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
  // 기본 재료(소금·물 등)는 집에 있다고 본다 (서버 추천 B7과 같은 규칙, packages/shared BasicIngredient)
  const has = (name: string) => owned.has(name) || isBasicIngredient(name);
  // 같은 재료가 두 줄일 수 있어서(국물용·고명용 대파) 이름으로 한 번만 센다
  const missingCount = new Set(ingredients.filter((i) => !has(i.name)).map((i) => i.name)).size;

  return (
    <Page title={title} back>
      {imageUrl ? (
        <img className={styles.image} src={imageUrl} alt={title} />
      ) : (
        <div className={styles.image} aria-hidden>
          {title[0]}
        </div>
      )}
      <p className={styles.summary}>
        {missingCount === 0 ? (
          <span className={styles.ready}>
            <img src={checkIcon} alt="" width={14} height={14} />
            재료 다 있어요
          </span>
        ) : (
          <span className={styles.missing}>재료 {missingCount}개 없음</span>
        )}
        <span>· 재료 {new Set(ingredients.map((i) => i.name)).size}개</span>
      </p>

      <h2 className={styles.head}>재료</h2>
      <ul className={styles.list}>
        {ingredients.map((item, i) => {
          const basic = !owned.has(item.name) && isBasicIngredient(item.name);
          const have = owned.has(item.name);
          return (
            <li key={i} className={styles.row}>
              <span className={styles.avatar} aria-hidden>
                {item.name[0]}
              </span>
              <span className={styles.text}>
                <span className={styles.name}>{item.name}</span>
                <span className={styles.amount}>{item.amount}</span>
              </span>
              {basic ? (
                <Badge tone="neutral">기본 재료</Badge>
              ) : (
                <Badge tone={have ? 'success' : 'danger'}>{have ? '있음' : '없음'}</Badge>
              )}
            </li>
          );
        })}
      </ul>

      <h2 className={styles.head}>조리 순서</h2>
      <ol className={styles.list}>
        {steps.map((step, i) => (
          <li key={i} className={styles.step}>
            <span className={styles.stepNo}>{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      {/* 아래 고정 버튼 (피그마 71:311) */}
      <div className={styles.bottom}>
        {addMissing.isSuccess ? (
          <p className={styles.caption} role="status">
            {addMissing.data.length > 0
              ? `장보기에 담았어요: ${addMissing.data.map((i) => i.name).join(', ')}`
              : '이미 장보기에 담겨 있어요'}
          </p>
        ) : null}
        {addMissing.isError ? (
          <p className={`${styles.caption} ${styles.error}`} role="alert">
            장보기에 담지 못했어요. 다시 눌러 주세요
          </p>
        ) : null}
        <Button
          title={missingCount === 0 ? '재료가 다 있어요' : `부족한 재료 ${missingCount}개 장보기에 담기`}
          block
          disabled={missingCount === 0}
          loading={addMissing.isPending}
          onClick={() => addMissing.mutate(id)}
        />
      </div>
    </Page>
  );
}
