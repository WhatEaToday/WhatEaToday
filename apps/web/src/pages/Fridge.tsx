import type { StorageType } from '@whateatoday/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useDeleteIngredient, useIngredients } from '../api/hooks';
import { Button, Checkbox, ConfirmDialog, EmptyState, ErrorState, IconButton, IngredientPhoto, Loading, Segmented, Toast } from '../components/ui';
import { daysUntil, todayString } from '../lib/expiry';
import { ingredientDetail, josa, monthDay, sortByExpiry, STORAGE_ICON, STORAGES } from '../lib/fridge';
import { isBasicItem } from '../lib/basicIngredients';
import styles from './Fridge.module.css';

const ADD_PATH = '/fridge/add';
const BASICS_PATH = '/fridge/basics';

/**
 * 내 냉장고 (피그마 12-11)
 * - 돋보기: 이름으로 찾기 / 휴지통: 지울 재료 고르기 → 삭제하기 (n) → 확인 창 → "재료 n개를 삭제했어요"
 * - 재료 추가 화면에서 오면 "OO를 냉장고에 넣었어요 · 되돌리기", 레시피 상세 "만들었어요"에서 오면 "재료 n개를 뺐어요" (#84)
 */
export default function FridgePage() {
  const { data: all, isPending, isError, refetch } = useIngredients();
  // 처음 넣어 둔 기본 재료(물·소금 등)는 목록·개수에서 숨긴다 (#71)
  const data = all?.filter((i) => !isBasicItem(i));
  // 기본재료 화면과 같게 물은 세지 않는다 (#83)
  const basicCount = all?.filter((i) => isBasicItem(i) && i.name !== '물').length ?? 0;
  const [filter, setFilter] = useState<StorageType | 'ALL'>('ALL');
  // 오른쪽 위 돋보기: null이면 닫힘, 문자열이면 이름으로 거른다
  const [search, setSearch] = useState<string | null>(null);
  // 휴지통을 누르면 고르기 모드. 고른 재료 id
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const remove = useDeleteIngredient();
  const [toast, setToast] = useState<{ message: string; icon?: ReactNode; undo?: () => void; id?: string } | undefined>(() => {
    const { added, removed, stored } = (location.state ?? {}) as { added?: { id: string; name: string }; removed?: number; stored?: number };
    if (removed) return { message: `재료 ${removed}개를 뺐어요` };
    if (stored) return { message: `산 재료 ${stored}개를 냉장고에 넣었어요` };
    return added
      ? { id: added.id, icon: <IngredientPhoto name={added.name} />, message: `${added.name}${josa(added.name, '을', '를')} 냉장고에 넣었어요`, undo: () => remove.mutate(added.id) }
      : undefined;
  });
  useEffect(() => {
    if (location.state) navigate('.', { replace: true, state: null }); // 새로고침하면 다시 뜨지 않게
  }, [location.state, navigate]);

  if (isPending) return <Loading message="냉장고를 여는 중이에요" />;
  if (!data) return <ErrorState onRetry={() => refetch()} />;

  const stopPicking = () => {
    setPicking(false);
    setPicked(new Set());
  };
  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const deletePicked = async () => {
    setDeleting(true);
    setDeleteFailed(false);
    const ids = [...picked];
    const results = await Promise.allSettled(ids.map((id) => remove.mutateAsync(id)));
    setDeleting(false);
    const failed = ids.filter((_, i) => results[i].status === 'rejected');
    if (failed.length > 0) {
      // 지우지 못한 것만 고른 채로 남겨서 다시 누를 수 있게
      setPicked(new Set(failed));
      setDeleteFailed(true);
      return;
    }
    setConfirm(false);
    stopPicking();
    setToast({ message: `재료 ${ids.length}개를 삭제했어요` });
  };

  const header = (
    <header className={styles.header}>
      <div>
        <h1 className={styles.title}>내 냉장고</h1>
        <p className={styles.sub}>
          재료 {data.length}개 · 오늘 {monthDay(todayString())}
        </p>
      </div>
      {data.length === 0 ? null : picking ? (
        <button type="button" className={styles.cancel} onClick={stopPicking}>
          취소
        </button>
      ) : (
        <div className={styles.actions}>
          <IconButton
            label={search === null ? '냉장고에서 찾기' : '찾기 닫기'}
            aria-expanded={search !== null}
            onClick={() => setSearch(search === null ? '' : null)}
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.83" strokeLinecap="round" aria-hidden>
              <path d="M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM18.3 18.3l-3.8-3.8" />
            </svg>
          </IconButton>
          <IconButton
            label="지울 재료 고르기"
            onClick={() => {
              setSearch(null);
              setPicking(true);
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
          </IconButton>
        </div>
      )}
    </header>
  );

  const basicsButton = (
    <button type="button" className={styles.basics} onClick={() => navigate(BASICS_PATH)}>
      기본재료 {basicCount}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m9 6 6 6-6 6" />
      </svg>
    </button>
  );

  const toastView = toast ? (
    <Toast
      key={toast.message}
      message={toast.message}
      icon={toast.icon}
      action={toast.undo ? { label: '되돌리기', onClick: toast.undo } : undefined}
      onClose={() => setToast(undefined)}
    />
  ) : null;

  if (data.length === 0) {
    return (
      <div className={styles.page}>
        {header}
        <EmptyState
          // 홈 '냉장고 비었을 때'와 같은 그림
          icon={
            <span className={styles.emptyIcon}>
              <svg width="40" height="40" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                <path d={STORAGE_ICON.FRIDGE} />
              </svg>
            </span>
          }
          title="냉장고가 비어 있어요"
          description={'가진 재료를 넣으면\n바로 만들 수 있는 요리를 찾아 드려요'}
          action={<Button title="재료 추가하기" icon="＋" block onClick={() => navigate(ADD_PATH)} />}
        />
        <div className={styles.emptyBasics}>{basicsButton}</div>
        {toastView}
      </div>
    );
  }

  const q = search?.trim() ?? '';
  const shown = q ? data.filter((i) => i.name.includes(q)) : data;
  // 찾는 동안에는 보관 위치 탭과 상관없이 전체에서 찾는다 (#57 리뷰: 냉장 탭에서 냉동 재료를 못 찾던 문제)
  const groups = STORAGES.filter((s) => q !== '' || filter === 'ALL' || s.type === filter)
    .map((s) => ({ ...s, items: sortByExpiry(shown.filter((i) => i.storage === s.type)) }))
    .filter((g) => g.items.length > 0);
  const count = (type: StorageType) => data.filter((i) => i.storage === type).length;

  return (
    <div className={styles.page}>
      {header}

      {/* 서버 연결이 끊겨도 마지막으로 받은 목록은 보여 준다 */}
      {isError ? (
        <div className={styles.offline} role="alert">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 8v5M12 16.5v.01" />
          </svg>
          <div className={styles.offlineText}>
            <p className={styles.offlineTitle}>연결이 끊겼어요</p>
            <p className={styles.offlineSub}>마지막으로 불러온 목록을 보여 줘요</p>
          </div>
          <button type="button" className={styles.textButton} onClick={() => refetch()}>
            다시 시도
          </button>
        </div>
      ) : null}

      <Segmented
        label="보관 위치"
        value={filter}
        onChange={setFilter}
        options={[{ type: 'ALL' as const, label: '전체', n: data.length }, ...STORAGES.map((s) => ({ ...s, n: count(s.type) }))].map((s) => ({
          value: s.type,
          label: `${s.label} ${s.n}`,
        }))}
      />

      {search !== null ? (
        <input
          autoFocus
          type="search"
          className={styles.searchInput}
          placeholder="냉장고에서 찾기"
          aria-label="냉장고에서 찾기"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      ) : null}

      {groups.length === 0 ? <p className={styles.none}>{q ? `‘${q}’ 재료가 없어요` : '여기에 둔 재료가 없어요'}</p> : null}

      {groups.map((g, n) => (
        <section key={g.type}>
          <div className={styles.groupHead}>
            <h2 className={styles.groupTitle}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={STORAGE_ICON[g.type]} />
              </svg>
              {g.label} <span className={styles.groupCount}>{g.items.length}</span>
            </h2>
            {/* 첫 구역 줄 오른쪽 (전체 탭이면 냉장 줄). 고르기 중에는 숨긴다 */}
            {n === 0 && !picking ? basicsButton : null}
          </div>
          <ul className={styles.list}>
            {g.items.map((i) => {
              const days = i.expiryDate ? daysUntil(i.expiryDate) : null;
              const on = picked.has(i.id);
              return (
                <li key={i.id} className={on || (!picking && toast?.id === i.id) ? styles.marked : undefined}>
                  <button
                    type="button"
                    className={styles.row}
                    aria-pressed={picking ? on : undefined}
                    onClick={() => (picking ? toggle(i.id) : navigate(`/fridge/${i.id}`))}
                  >
                    <span className={styles.avatar} aria-hidden>
                      <IngredientPhoto name={i.name} />
                    </span>
                    <div className={styles.text}>
                      <p className={styles.name}>{i.name}</p>
                      <p className={styles.detail}>{ingredientDetail(i)}</p>
                    </div>
                    {/* 내일까지 남았거나 지난 재료만 빨간 꼬리표 (피그마 '임박') */}
                    {days !== null && days <= 1 ? <span className={styles.soon}>{days < 0 ? '지남' : '임박'}</span> : null}
                  </button>
                  {picking ? <Checkbox label={`${i.name} 고르기`} checked={on} onChange={() => toggle(i.id)} /> : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {picking ? (
        <div className={styles.bottom}>
          <Button title={`삭제하기 (${picked.size})`} variant="danger" block disabled={picked.size === 0} onClick={() => setConfirm(true)} />
        </div>
      ) : (
        <button type="button" className={styles.fab} aria-label="재료 추가" onClick={() => navigate(ADD_PATH)}>
          <svg width="28" height="28" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" aria-hidden>
            <path d="M11 4.6v12.8M4.6 11h12.8" />
          </svg>
        </button>
      )}

      <ConfirmDialog
        open={confirm}
        title={`재료 ${picked.size}개를 삭제할까요?`}
        description="삭제하면 되돌릴 수 없어요."
        confirmLabel="삭제"
        loading={deleting}
        error={deleteFailed ? '일부를 지우지 못했어요. 다시 눌러 주세요' : undefined}
        onConfirm={deletePicked}
        onClose={() => {
          setConfirm(false);
          setDeleteFailed(false);
        }}
      />

      {toastView}
    </div>
  );
}
