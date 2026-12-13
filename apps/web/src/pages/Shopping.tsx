import { useQueries } from '@tanstack/react-query';
import type { ShoppingItem } from '@whateatoday/shared';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api/client';
import {
  useAddShoppingItem,
  useDeleteShoppingItem,
  useSetShoppingItemChecked,
  useSetShoppingItemQuantity,
  useShoppingItems,
} from '../api/hooks';
import { Page } from '../components/layout/Page';
import { ScreenEmpty, ScreenError, ScreenLoading } from '../components/state/ScreenState';
import { Button, Checkbox, IconButton, TextField, Toast } from '../components/ui';
import { amountIn } from '../lib/recipeAmount';
import styles from './Shopping.module.css';

const MAX_QUANTITY = 99; // 서버와 약속한 값 (#109)

// 장보기 (F5): 직접 추가, 개수 고르기, 산 것 체크(줄 긋기), 삭제, 어느 레시피에서 얼마나 담았는지 표시, 산 것을 냉장고로 (구매 완료)
export default function ShoppingPage() {
  const items = useShoppingItems();
  const add = useAddShoppingItem();
  const setChecked = useSetShoppingItemChecked();
  const setQuantity = useSetShoppingItemQuantity();
  const remove = useDeleteShoppingItem();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [shareNote, setShareNote] = useState<string | null>(null);

  // 담은 레시피 이름과 양: 상세 화면과 같은 캐시(['recipes', id])라 이미 본 레시피는 다시 부르지 않는다
  const recipeIds = [...new Set(items.data?.flatMap((i) => (i.fromRecipeId ? [i.fromRecipeId] : [])) ?? [])];
  const recipes = useQueries({
    queries: recipeIds.map((id) => ({ queryKey: ['recipes', id], queryFn: () => api.getRecipe(id) })),
  });
  const recipeOf = new Map(recipeIds.map((id, i) => [id, recipes[i].data]));
  // 레시피에 적힌 양. 직접 추가한 재료는 없다
  const amountOf = (i: ShoppingItem) => amountIn((i.fromRecipeId && recipeOf.get(i.fromRecipeId)?.ingredients) || [], i.name);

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
    setQuantity.reset();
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

  // 공유: 아직 안 산 것만 글로 보낸다. 휴대폰은 기본 공유 창(카톡·메시지·메모), PC는 복사 (피그마 장보기 · 공유)
  const toBuy = sorted.filter((i) => !i.checked);
  const boughtCount = sorted.length - toBuy.length;
  const share = async () => {
    const line = (i: ShoppingItem) => {
      const from = i.fromRecipeId ? recipeOf.get(i.fromRecipeId)?.title : undefined;
      const amount = amountOf(i);
      return `- ${i.name}${i.quantity ? ` ${i.quantity}개` : ''}${from ? ` (${[from, amount].filter(Boolean).join(' ')})` : ''}`;
    };
    const text = ['[오늘 뭐 먹지] 장보기 목록', ...toBuy.map(line)].join('\n');
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        // 공유 창을 그냥 닫은 것(AbortError)이면 끝. 다른 오류면 복사로 넘어간다
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShareNote('장보기 목록을 복사했어요');
    } catch {
      // 권한이 없거나 http라 복사가 막힌 경우
      setShareNote('복사하지 못했어요');
    }
  };
  const shareButton =
    toBuy.length > 0 ? (
      <IconButton label="장보기 목록 보내기" onClick={share}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 15V3M7 8l5-5 5 5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
      </IconButton>
    ) : null;
  const failed = add.isError || setChecked.isError || setQuantity.isError || remove.isError;

  return (
    <Page title="장보기" right={shareButton}>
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
          title="장보기 목록이 비어 있어요"
          description={'레시피에서 부족한 재료를 담거나\n위에서 직접 추가해 보세요'}
        />
      ) : (
        <ul className={boughtCount > 0 ? `${styles.list} ${styles.withBottom}` : styles.list}>
          {sorted.map((item) => (
            <li key={item.id} className={styles.row}>
              <label className={styles.check}>
                <Checkbox
                  label={`${item.name} 샀어요`}
                  checked={item.checked}
                  onChange={(checked) => {
                    clearErrors();
                    setChecked.mutate({ id: item.id, checked });
                  }}
                />
                <span className={styles.text}>
                  <span className={item.checked ? styles.done : styles.name}>{item.name}</span>
                  {amountOf(item) ? <span className={styles.amount}>{amountOf(item)}</span> : null}
                </span>
              </label>
              {item.fromRecipeId ? (
                <Link className={styles.from} to={`/recipe/${item.fromRecipeId}`}>
                  {recipeOf.get(item.fromRecipeId)?.title ?? '레시피'}
                </Link>
              ) : null}
              {/* 서버가 개수를 줄 때만 (#109). 산 것은 개수만 보여 준다 */}
              {item.quantity === undefined ? null : item.checked ? (
                <span className={styles.bought}>{item.quantity}개</span>
              ) : (
                <Quantity
                  name={item.name}
                  value={item.quantity}
                  onChange={(quantity) => {
                    clearErrors();
                    setQuantity.mutate({ id: item.id, quantity });
                  }}
                />
              )}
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

      {/* 산 것이 있을 때만: 수량·보관 위치·유통기한을 확인하고 냉장고로 옮긴다 */}
      {boughtCount > 0 ? (
        <div className={styles.bottom}>
          <Button title={`구매 완료 (${boughtCount})`} block onClick={() => navigate('/shopping/store')} />
        </div>
      ) : null}

      {shareNote ? <Toast message={shareNote} onClose={() => setShareNote(null)} /> : null}
    </Page>
  );
}

/** 살 개수 − 1 + (피그마 장보기 544:580) */
function Quantity({ name, value, onChange }: { name: string; value: number; onChange: (value: number) => void }) {
  const button = (label: string, d: string, next: number) => (
    <button type="button" aria-label={`${name} ${label}`} disabled={next < 1 || next > MAX_QUANTITY} onClick={() => onChange(next)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <path d={d} />
      </svg>
    </button>
  );
  return (
    <div className={styles.quantity} role="group" aria-label={`${name} 개수`}>
      {button('하나 빼기', 'M5 12h14', value - 1)}
      <span aria-live="polite">{value}</span>
      {button('하나 더하기', 'M12 5v14M5 12h14', value + 1)}
    </div>
  );
}
