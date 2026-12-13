import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAddMissingToShopping, useRecipe, useShoppingItems } from '../api/hooks';
import { Page } from '../components/layout/Page';
import { UsedSheet } from '../components/recipe/UsedSheet';
import { Button, ErrorState, IngredientPhoto, Loading, StatusIcon } from '../components/ui';
import styles from './RecipeDetail.module.css';

// 레시피 상세 (F4). 피그마 레시피 상세(348:708)
export default function RecipeDetailPage() {
  const { id = '' } = useParams();
  const recipe = useRecipe(id);
  const shopping = useShoppingItems();
  const addMissing = useAddMissingToShopping();
  const navigate = useNavigate();
  // "만들었어요"를 눌러 다 쓴 재료 고르기 창이 열렸는지 (#84)
  const [cooked, setCooked] = useState(false);

  if (recipe.isPending) return <Loading message="레시피를 불러오는 중" />;
  if (recipe.isError) {
    return (
      <Page title="레시피" back small>
        <ErrorState
          message="레시피를 불러오지 못했어요"
          description="없는 레시피일 수 있어요. 목록에서 다시 골라 주세요"
          onRetry={() => {
            recipe.refetch();
          }}
        />
      </Page>
    );
  }

  const { title, imageUrl, imageCredit, ingredients, steps } = recipe.data;
  // 같은 재료가 두 줄일 수 있어서(국물용·고명용 대파) 이름으로 한 번만 센다
  const missing = [...new Set(ingredients.filter((i) => !i.have).map((i) => i.name))];
  // 장보기에 이미 다 있으면(산 것으로 체크한 건 빼고) 다시 담을 필요가 없다
  const toBuy = new Set(shopping.data?.filter((i) => !i.checked).map((i) => i.name));
  const allAdded = missing.every((name) => toBuy.has(name));

  return (
    <Page title={title} back small>
      {imageUrl ? (
        <img className={styles.image} src={imageUrl} alt={title} />
      ) : (
        <div className={styles.image} aria-hidden>
          {title[0]}
        </div>
      )}

      <h2 className={styles.head}>재료</h2>
      <ul className={styles.list}>
        {ingredients.map((item, i) => {
          return (
            <li key={i} className={styles.row}>
              <span className={styles.avatar} aria-hidden>
                <IngredientPhoto name={item.name} />
              </span>
              <span className={styles.text}>
                <span className={styles.name}>{item.name}</span>
                <span className={styles.amount}>{item.amount}</span>
              </span>
              {/* 있으면 ✓, 없으면 ✗ (피그마). 기본 재료(소금 등)도 서버가 have로 주므로 ✓ (#42) */}
              <StatusIcon status={item.have ? 'have' : 'missing'} />
            </li>
          );
        })}
      </ul>

      {/* 재료가 다 있으면 담을 게 없어서 버튼도 없다 */}
      {missing.length > 0 ? (
        <div className={styles.addMissing} aria-live="polite">
          <Button
            title={allAdded ? '장보기에 담았어요' : `부족한 재료 ${missing.length}개 장보기에 담기`}
            // 담은 뒤에는 회색 (primary의 disabled 모양, 피그마 497:513)
            variant={allAdded ? 'primary' : 'outline'}
            block
            disabled={allAdded}
            loading={addMissing.isPending}
            onClick={() => addMissing.mutate(id)}
          />
          {addMissing.isError ? (
            <p className={styles.error} role="alert">
              장보기에 담지 못했어요. 다시 눌러 주세요
            </p>
          ) : null}
        </div>
      ) : null}

      <h2 className={styles.head}>조리 순서</h2>
      <ol className={styles.list}>
        {steps.map((step, i) => (
          <li key={i} className={styles.step}>
            <span className={styles.stepNo}>{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      {/* CC BY 사진은 찍은 사람과 라이선스를 보여 주는 게 조건이다. 나머지 사진은 서버가 null을 준다 (#102) */}
      {imageCredit ? (
        <a className={styles.credit} href={imageCredit.url} target="_blank" rel="noreferrer">
          {imageCredit.text}
        </a>
      ) : null}

      {/* 아래 고정 버튼 (피그마 348:763) */}
      <div className={styles.bottom}>
        <Button title="만들었어요" block onClick={() => setCooked(true)} />
      </div>

      {cooked ? (
        <UsedSheet
          ingredients={ingredients}
          onClose={() => setCooked(false)}
          onRemoved={(count) => navigate('/fridge', { state: { removed: count } })}
        />
      ) : null}
    </Page>
  );
}
