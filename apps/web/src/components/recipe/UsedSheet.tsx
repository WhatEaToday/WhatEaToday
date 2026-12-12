import type { RecipeIngredient } from '@whateatoday/shared';
import { useEffect, useRef, useState } from 'react';
import { useDeleteIngredient, useIngredients } from '../../api/hooks';
import { usedRows } from '../../lib/cooked';
import { ingredientDetail } from '../../lib/fridge';
import { Button, Checkbox, IngredientPhoto } from '../ui';
import styles from './UsedSheet.module.css';

/**
 * "만들었어요"를 누르면 아래에서 올라오는 창: 다 쓴 재료를 골라 냉장고에서 뺀다 (#84, 피그마 493:548)
 * - 처음엔 아무것도 고르지 않는다 (남은 재료를 실수로 지우지 않게)
 * - 열 때만 그린다: {open ? <UsedSheet ... /> : null}. 닫으면 고른 것도 사라진다
 */
export function UsedSheet({
  ingredients,
  onRemoved,
  onClose,
}: {
  ingredients: RecipeIngredient[];
  /** 고른 재료를 모두 뺐을 때, 또는 일부만 빠진 채로 닫을 때. count = 뺀 개수 */
  onRemoved: (count: number) => void;
  /** 하나도 빼지 않고 닫을 때 */
  onClose: () => void;
}) {
  const fridge = useIngredients();
  const remove = useDeleteIngredient();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [removing, setRemoving] = useState(false);
  const [failed, setFailed] = useState(false);
  const removedCount = useRef(0); // 일부 실패 뒤 다시 눌러도 앞에서 뺀 것까지 센다

  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close(); // 닫으면 포커스가 '만들었어요' 버튼으로 돌아간다
  }, []);

  const rows = usedRows(ingredients, fridge.data ?? []);
  // 일부만 빠진 뒤 닫아도 이미 뺀 것은 알려 준다 (#88 리뷰)
  const leave = () => {
    if (removedCount.current > 0) onRemoved(removedCount.current);
    else onClose();
  };
  // 빼는 중에는 닫지 않는다 (어디까지 빠졌는지 알 수 없게 된다)
  const close = () => {
    if (!removing) leave();
  };
  const toggle = (id: string) => {
    if (removing) return;
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const removePicked = async () => {
    setRemoving(true);
    setFailed(false);
    const ids = [...picked];
    const results = await Promise.allSettled(ids.map((id) => remove.mutateAsync(id)));
    setRemoving(false);
    const left = ids.filter((_, i) => results[i].status === 'rejected');
    removedCount.current += ids.length - left.length;
    if (left.length > 0) {
      // 빼지 못한 것만 고른 채로 남겨서 다시 누를 수 있게 (내 냉장고 골라 지우기와 같은 방식)
      setPicked(new Set(left));
      setFailed(true);
      return;
    }
    onRemoved(removedCount.current);
  };

  let guide = '고른 재료만 냉장고에서 빼요. 남은 건 그대로 두세요';
  if (!fridge.data) guide = fridge.isError ? '냉장고를 불러오지 못했어요' : '냉장고를 여는 중이에요';
  else if (rows.length === 0) guide = '이 요리에 쓴 재료가 냉장고에 없어요';

  return (
    <dialog
      ref={ref}
      className={styles.sheet}
      aria-labelledby="used-title"
      onCancel={(e) => {
        if (removing) e.preventDefault(); // Esc
      }}
      // 개발 모드는 effect를 두 번 돌려서 닫힘 알림이 늦게 온다: 정말 닫혔을 때만
      onClose={() => {
        if (!ref.current?.open) leave();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close(); // 바깥 어두운 곳
      }}
    >
      <div className={styles.body}>
        <h2 id="used-title" className={styles.title}>
          다 쓴 재료를 골라 주세요
        </h2>
        <p className={styles.guide} role="status">
          {guide}
        </p>
        {rows.length > 0 ? (
          <ul className={styles.list}>
            {rows.map((row) => (
              <li key={row.id}>
                <label className={picked.has(row.id) ? `${styles.row} ${styles.picked}` : styles.row}>
                  <span className={styles.avatar} aria-hidden>
                    <IngredientPhoto name={row.name} />
                  </span>
                  <span className={styles.text}>
                    <span className={styles.name}>{row.name}</span>
                    <span className={styles.detail}>{ingredientDetail(row)}</span>
                  </span>
                  <Checkbox label={`${row.name} ${ingredientDetail(row)} 다 썼어요`} checked={picked.has(row.id)} onChange={() => toggle(row.id)} />
                </label>
              </li>
            ))}
          </ul>
        ) : null}
        <div className={styles.actions}>
          {failed ? (
            <p className={styles.error} role="alert">
              일부를 빼지 못했어요. 다시 눌러 주세요
            </p>
          ) : null}
          {!fridge.data && fridge.isError ? (
            <Button title="다시 시도" block loading={fridge.isFetching} onClick={() => fridge.refetch()} />
          ) : rows.length > 0 ? (
            <Button title={`냉장고에서 빼기 (${picked.size})`} block disabled={picked.size === 0} loading={removing} onClick={removePicked} />
          ) : null}
          <button type="button" className={styles.none} disabled={removing} onClick={close}>
            {rows.length > 0 ? '다 쓴 재료가 없어요' : '닫기'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
