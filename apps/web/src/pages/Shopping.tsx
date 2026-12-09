import { useQueries } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import { useAddShoppingItem, useDeleteShoppingItem, useSetShoppingItemChecked, useShoppingItems } from '../api/hooks';
import { Page } from '../components/layout/Page';
import { ScreenEmpty, ScreenError, ScreenLoading } from '../components/state/ScreenState';
import { Button, TextField } from '../components/ui';
import styles from './Shopping.module.css';

// 장보기 (F5): 직접 추가, 산 것 체크(줄 긋기), 삭제, 어느 레시피에서 담았는지 표시
export default function ShoppingPage() {
  const items = useShoppingItems();
  const add = useAddShoppingItem();
  const setChecked = useSetShoppingItemChecked();
  const remove = useDeleteShoppingItem();
  const [name, setName] = useState('');

  // 담은 레시피 이름: 상세 화면과 같은 캐시(['recipes', id])라 이미 본 레시피는 다시 부르지 않는다
  const recipeIds = [...new Set(items.data?.flatMap((i) => (i.fromRecipeId ? [i.fromRecipeId] : [])) ?? [])];
  const recipes = useQueries({
    queries: recipeIds.map((id) => ({ queryKey: ['recipes', id], queryFn: () => api.getRecipe(id) })),
  });
  const recipeTitle = new Map(recipeIds.map((id, i) => [id, recipes[i].data?.title]));

  // 불러오는 중·오류도 Page 안에 넣어 제목이 깜빡이지 않게 한다
  if (items.isPending || items.isError) {
    return (
      <Page title="장보기">
        {items.isPending ? (
          <ScreenLoading message="장보기 목록을 불러오는 중" />
        ) : (
          <ScreenError message="장보기 목록을 불러오지 못했어요" onRetry={() => items.refetch()} />
        )}
      </Page>
    );
  }

  const trimmed = name.trim();
  const duplicate = items.data.some((i) => !i.checked && i.name === trimmed);
  // 저장 실패 알림은 바로 다음 동작을 하면 지운다 (앞 실패가 계속 남지 않게)
  const clearErrors = () => {
    add.reset();
    setChecked.reset();
    remove.reset();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!trimmed || duplicate) return;
    clearErrors();
    add.mutate({ name: trimmed }, { onSuccess: () => setName('') });
  };

  // 아직 안 산 것을 위로, 산 것은 아래로
  const sorted = [...items.data].sort((a, b) => Number(a.checked) - Number(b.checked));
  const failed = add.isError || setChecked.isError || remove.isError;

  return (
    <Page title="장보기">
      <form className={styles.form} onSubmit={submit}>
        <TextField
          className={styles.input}
          aria-label="살 재료 이름"
          placeholder="필요한 재료를 적어 주세요"
          value={name}
          onChange={(e) => setName(e.target.value)}
          hint={duplicate ? '이미 장보기에 있어요' : undefined}
        />
        <Button title="추가" type="submit" disabled={!trimmed || duplicate} loading={add.isPending} />
      </form>

      {failed ? (
        <p className={styles.error} role="alert">
          저장하지 못했어요. 다시 해 주세요
        </p>
      ) : null}

      {sorted.length === 0 ? (
        <ScreenEmpty
          underForm
          icon="bag"
          title="장보기 목록이 비어 있어요"
          description={'레시피에서 부족한 재료를 담거나\n위에서 직접 추가해 보세요'}
        />
      ) : (
        <ul className={styles.list}>
          {sorted.map((item) => (
            <li key={item.id} className={styles.row}>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => {
                    clearErrors();
                    setChecked.mutate({ id: item.id, checked: e.target.checked });
                  }}
                />
                <span className={item.checked ? styles.done : styles.name}>{item.name}</span>
              </label>
              {item.fromRecipeId ? (
                <Link className={styles.from} to={`/recipe/${item.fromRecipeId}`}>
                  {recipeTitle.get(item.fromRecipeId) ?? '레시피'}
                </Link>
              ) : null}
              <button
                type="button"
                className={styles.delete}
                aria-label={`${item.name} 삭제`}
                onClick={() => {
                  clearErrors();
                  remove.mutate(item.id);
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
