import { useState } from 'react';
import { useParams } from 'react-router';
import { useAddMissingToShopping, useDeleteIngredient, useIngredients, useRecipe } from '../api/hooks';
import { Page } from '../components/layout/Page';
import { Button, Checkbox, ConfirmDialog, ErrorState, Loading, StatusIcon } from '../components/ui';
import { usedRows } from '../lib/cooked';
import { ingredientDetail } from '../lib/fridge';
import styles from './RecipeDetail.module.css';

// 레시피 상세 (F4). 피그마 페이지 2 레시피 상세(139:304)
export default function RecipeDetailPage() {
  const { id = '' } = useParams();
  const recipe = useRecipe(id);
  const addMissing = useAddMissingToShopping();
  const fridge = useIngredients();
  const remove = useDeleteIngredient();
  // "만들었어요" (#84): 다 쓴 재료를 골라 냉장고에서 뺀다. 처음엔 아무것도 고르지 않는다 (남은 재료를 실수로 지우지 않게)
  const [cooking, setCooking] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [removing, setRemoving] = useState(false);
  const [removeFailed, setRemoveFailed] = useState(false);
  // 어느 레시피에서 뺐는지 같이 둔다: 다른 레시피로 옮겨도 같은 화면 컴포넌트라 상태가 남는다
  const [removed, setRemoved] = useState<{ recipeId: string; count: number } | null>(null);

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

  const { title, imageUrl, ingredients, steps } = recipe.data;
  // 같은 재료가 두 줄일 수 있어서(국물용·고명용 대파) 이름으로 한 번만 센다
  const missingCount = new Set(ingredients.filter((i) => !i.have).map((i) => i.name)).size;
  const used = usedRows(ingredients, fridge.data ?? []);

  const toggle = (rowId: string) =>
    !removing &&
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  const closeCooking = () => {
    setCooking(false);
    setPicked(new Set());
    setRemoveFailed(false);
  };
  const removePicked = async () => {
    setRemoving(true);
    setRemoveFailed(false);
    const ids = [...picked];
    const results = await Promise.allSettled(ids.map((rowId) => remove.mutateAsync(rowId)));
    setRemoving(false);
    const failed = ids.filter((_, i) => results[i].status === 'rejected');
    if (failed.length > 0) {
      // 지우지 못한 것만 고른 채로 남겨서 다시 누를 수 있게 (내 냉장고 골라 지우기와 같은 방식)
      setPicked(new Set(failed));
      setRemoveFailed(true);
      return;
    }
    closeCooking();
    setRemoved({ recipeId: id, count: ids.length });
  };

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
                {item.name[0]}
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

      <h2 className={styles.head}>조리 순서</h2>
      <ol className={styles.list}>
        {steps.map((step, i) => (
          <li key={i} className={styles.step}>
            <span className={styles.stepNo}>{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      {/* 아래 고정 버튼 (피그마 139:383) */}
      <div className={styles.bottom}>
        {addMissing.isSuccess ? (
          <p className={styles.caption} role="status">
            {addMissing.data.length > 0
              ? `장보기에 담았어요: ${addMissing.data.map((i) => i.name).join(', ')}`
              : '이미 장보기에 담겨 있어요'}
          </p>
        ) : null}
        {removed?.recipeId === id ? (
          <p className={styles.caption} role="status">
            다 쓴 재료 {removed.count}개를 냉장고에서 뺐어요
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
          onClick={() => {
            setRemoved(null);
            addMissing.mutate(id);
          }}
        />
        <Button
          title="만들었어요"
          variant="outline"
          block
          onClick={() => {
            setRemoved(null);
            addMissing.reset();
            if (fridge.isError) void fridge.refetch();
            setCooking(true);
          }}
        />
      </div>

      <ConfirmDialog
        open={cooking}
        title="다 쓴 재료를 골라 주세요"
        description={
          !fridge.data
            ? fridge.isError && !fridge.isFetching
              ? '냉장고를 불러오지 못했어요. 닫고 다시 눌러 주세요'
              : '냉장고를 여는 중이에요'
            : used.length > 0
              ? '고른 재료만 냉장고에서 빼요. 남은 재료는 고르지 마세요'
              : '이 요리에 쓴 재료가 냉장고에 없어요'
        }
        confirmLabel={`냉장고에서 빼기 (${picked.size})`}
        confirmDisabled={picked.size === 0}
        loading={removing}
        error={removeFailed ? '일부를 빼지 못했어요. 다시 눌러 주세요' : undefined}
        onConfirm={removePicked}
        onClose={closeCooking}
      >
        {used.length > 0 ? (
          <ul className={styles.pickList}>
            {used.map((row) => (
              <li key={row.id}>
                <label className={styles.pickRow}>
                  <span className={styles.text}>
                    <span className={styles.name}>{row.name}</span>
                    <span className={styles.amount}>{ingredientDetail(row)}</span>
                  </span>
                  <Checkbox label={`${row.name} ${ingredientDetail(row)} 다 썼어요`} checked={picked.has(row.id)} onChange={() => toggle(row.id)} />
                </label>
              </li>
            ))}
          </ul>
        ) : null}
      </ConfirmDialog>
    </Page>
  );
}
