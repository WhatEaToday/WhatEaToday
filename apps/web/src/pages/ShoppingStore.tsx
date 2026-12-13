import type { ShoppingItem } from '@whateatoday/shared';
import { useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAddIngredient, useDeleteShoppingItem, useIngredientMastersOf, useIngredients, useShoppingItems } from '../api/hooks';
import chevronIcon from '../assets/icons/chevron.svg';
import { IngredientForm, type IngredientValues } from '../components/fridge/IngredientForm';
import { Page } from '../components/layout/Page';
import { ScreenError, ScreenLoading } from '../components/state/ScreenState';
import { Button, IngredientPhoto } from '../components/ui';
import { isBasicItem } from '../lib/basicIngredients';
import { boughtInput, shelfDaysOf } from '../lib/bought';
import { todayString } from '../lib/expiry';
import { monthDay, STORAGES } from '../lib/fridge';
import styles from './ShoppingStore.module.css';

const detail = (v: IngredientValues) =>
  [`${v.quantity}${v.unit}`, STORAGES.find((s) => s.type === v.storage)?.label, v.expiryDate ? `${monthDay(v.expiryDate)}까지` : '기한 없음'].join(' · ');

/**
 * 구매한 재료 (피그마 528:550, 정보 고치기 528:641): 장보기에서 체크한 재료를 한꺼번에 냉장고로 옮긴다 (장보기 '구매 완료').
 * 기본값을 미리 채워 두고, 줄을 누르면 수량·보관 위치·유통기한을 고친다. 넣은 재료는 장보기에서 지운다
 */
export default function ShoppingStorePage() {
  const items = useShoppingItems();
  const bought = items.data?.filter((i) => i.checked) ?? [];
  const masters = useIngredientMastersOf(bought.map((i) => i.name));
  const fridge = useIngredients();
  const add = useAddIngredient();
  const removeItem = useDeleteShoppingItem();
  const navigate = useNavigate();
  // 고치는 재료는 주소 기록에 둔다: 휴대폰 뒤로 가기가 목록으로 돌아오게
  const editingId = (useLocation().state as { editing?: string } | null)?.editing;
  const [edits, setEdits] = useState<Record<string, IngredientValues>>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFridge = useRef(new Set<string>()); // 냉장고에 넣은 장보기 id: 장보기에서 지우기만 실패했을 때 다시 눌러도 두 번 넣지 않는다

  if (items.isError && !items.data) {
    return (
      <Page title="구매한 재료" back small>
        <ScreenError message="장보기 목록을 불러오지 못했어요" onRetry={() => items.refetch()} />
      </Page>
    );
  }
  // 보관 일수를 다 불러온 뒤 그린다 (그리고 나서 날짜가 바뀌지 않게). 실패한 재료는 기한 없음으로 채운다
  if (items.isPending || fridge.isPending || masters.some((m) => m.isPending) || (saving && bought.length === 0)) {
    return (
      <Page title="구매한 재료" back small>
        <ScreenLoading message={saving ? '냉장고에 넣는 중' : '구매한 재료를 불러오는 중'} />
      </Page>
    );
  }
  if (bought.length === 0) return <Navigate to="/shopping" replace />;

  const rows = bought.map((item, i) => {
    const shelfDays = shelfDaysOf(item.name, masters[i].data);
    return { item, shelfDays, input: { ...boughtInput(item.name, shelfDays, todayString(), item.quantity), ...edits[item.id] } };
  });

  const editing = rows.find((r) => r.item.id === editingId);
  if (editing) {
    const { name, ...values } = editing.input;
    return (
      <Page title="구매한 재료 정보" back small>
        <IngredientForm
          key={editing.item.id}
          edit
          initial={values}
          shelfDays={editing.shelfDays}
          submitLabel="확인"
          saving={false}
          onSubmit={(v) => {
            setEdits((prev) => ({ ...prev, [editing.item.id]: v }));
            navigate(-1);
          }}
        >
          <div className={styles.summary}>
            <span className={`${styles.avatar} ${styles.big}`} aria-hidden>
              <IngredientPhoto name={name} />
            </span>
            <h2 className={styles.summaryName}>{name}</h2>
          </div>
        </IngredientForm>
      </Page>
    );
  }

  const store = async ({ item, input }: { item: ShoppingItem; input: (typeof rows)[number]['input'] }) => {
    if (!inFridge.current.has(item.id)) {
      // 이미 있는 기본재료(소금 등)는 또 넣지 않는다: 같은 줄이 두 개가 돼 '기본재료 n'이 틀린다
      const owned = isBasicItem(input) && fridge.data?.some((f) => f.name === input.name && isBasicItem(f));
      if (!owned) await add.mutateAsync(input);
      inFridge.current.add(item.id);
    }
    await removeItem.mutateAsync(item.id);
  };
  const storeAll = async () => {
    setSaving(true);
    setFailed(false);
    const results = await Promise.allSettled(rows.map(store));
    if (results.some((r) => r.status === 'rejected')) {
      // 넣은 것은 목록에서 사라지고 못 넣은 것만 남는다
      setSaving(false);
      setFailed(true);
      return;
    }
    navigate('/fridge', { replace: true, state: { stored: inFridge.current.size } });
  };

  return (
    <Page title="구매한 재료" back small>
      <p className={styles.guide}>수량, 보관 위치, 유통기한을 확인해 주세요. 누르면 고칠 수 있어요</p>
      <ul className={styles.list}>
        {rows.map(({ item, input }) => (
          <li key={item.id}>
            <button type="button" className={styles.row} disabled={saving} onClick={() => navigate('.', { state: { editing: item.id } })}>
              <span className={styles.avatar} aria-hidden>
                <IngredientPhoto name={item.name} />
              </span>
              <span className={styles.text}>
                <span className={styles.name}>{item.name}</span>
                <span className={styles.detail}>{detail(input)}</span>
              </span>
              <img src={chevronIcon} alt="" width={18} height={18} />
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.bottom}>
        {failed ? (
          <p className={styles.error} role="alert">
            일부를 넣지 못했어요. 다시 눌러 주세요
          </p>
        ) : null}
        <Button title={`냉장고에 넣기 (${rows.length})`} block loading={saving} onClick={storeAll} />
      </div>
    </Page>
  );
}
