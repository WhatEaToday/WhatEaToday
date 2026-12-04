import type { StorageType } from '@whateatoday/shared';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useDeleteIngredient, useIngredients } from '../api/hooks';
import { Button, EmptyState, ErrorState, ExpiryBadge, Loading } from '../components/ui';
import { expiryLabel, todayString } from '../lib/expiry';
import { expiringSoon, ingredientDetail, josa, monthDay, sortByExpiry, STORAGES } from '../lib/fridge';
import styles from './Fridge.module.css';

const ADD_PATH = '/fridge/add';

// 보관 위치 아이콘 (피그마 내 냉장고 화면)
const STORAGE_ICON: Record<StorageType, string> = {
  FRIDGE: 'M5.6 2.25h6.8a1.5 1.5 0 0 1 1.5 1.5v10.5a1.5 1.5 0 0 1-1.5 1.5H5.6a1.5 1.5 0 0 1-1.5-1.5V3.75a1.5 1.5 0 0 1 1.5-1.5ZM4.1 7.5h9.8M6.75 4.5v1.1M6.75 9.75V12',
  FREEZER: 'M9 2.25v13.5M3.15 5.6l11.7 6.8M3.15 12.4l11.7-6.8',
  ROOM: 'M9 15l6-3V6L9 3 3 6v6l6 3ZM3 6l6 3M15 6 9 9M9 15V9',
};

export default function FridgePage() {
  const { data, isPending, isError, refetch } = useIngredients();
  const [filter, setFilter] = useState<StorageType | 'ALL'>('ALL');
  const navigate = useNavigate();
  const location = useLocation();
  const remove = useDeleteIngredient();
  // 재료 추가 화면에서 넘어오면 "OO를 냉장고에 넣었어요 · 되돌리기"를 4초 보여 준다
  const [added, setAdded] = useState<{ id: string; name: string } | undefined>(
    (location.state as { added?: { id: string; name: string } } | null)?.added,
  );
  useEffect(() => {
    if (!added) return;
    navigate('.', { replace: true, state: null }); // 새로고침하면 다시 뜨지 않게
    const t = setTimeout(() => setAdded(undefined), 4000);
    return () => clearTimeout(t);
  }, [added, navigate]);

  if (isPending) return <Loading message="냉장고를 여는 중이에요" />;
  if (!data) return <ErrorState onRetry={() => refetch()} />;

  const header = (
    <header className={styles.header}>
      <h1 className={styles.title}>내 냉장고</h1>
      <p className={styles.sub}>
        재료 {data.length}개 · 오늘 {monthDay(todayString())}
      </p>
    </header>
  );

  if (data.length === 0) {
    return (
      <div className={styles.page}>
        {header}
        <EmptyState
          icon="🧊"
          title="냉장고가 비어 있어요"
          description={'가진 재료를 넣으면\n바로 만들 수 있는 요리를 찾아 드려요'}
          action={<Button title="재료 추가하기" icon="＋" block onClick={() => navigate(ADD_PATH)} />}
        />
      </div>
    );
  }

  const soon = expiringSoon(data);
  const groups = STORAGES.filter((s) => filter === 'ALL' || s.type === filter)
    .map((s) => ({ ...s, items: sortByExpiry(data.filter((i) => i.storage === s.type)) }))
    .filter((g) => g.items.length > 0);
  const count = (type: StorageType) => data.filter((i) => i.storage === type).length;

  return (
    <div className={styles.page}>
      {header}

      {/* 서버 연결이 끊겨도 마지막으로 받은 목록은 보여 준다 */}
      {isError ? (
        <div className={styles.offline} role="alert">
          <div>
            <p className={styles.offlineTitle}>연결이 끊겼어요</p>
            <p className={styles.offlineSub}>마지막으로 불러온 목록을 보여 줘요</p>
          </div>
          <button type="button" className={styles.textButton} onClick={() => refetch()}>
            다시 시도
          </button>
        </div>
      ) : null}

      {soon.length > 0 ? (
        <section className={styles.alert}>
          <div>
            <p className={styles.alertTitle}>3일 안에 상해요</p>
            <p className={styles.alertSub}>
              {soon
                .slice(0, 3)
                .map((i) => `${i.name} ${expiryLabel(i.expiryDate)}`)
                .join(' · ')}
            </p>
          </div>
          <button type="button" className={styles.pill} onClick={() => navigate('/recommend')}>
            요리 찾기
          </button>
        </section>
      ) : null}

      <div className={styles.segmented} role="group" aria-label="보관 위치">
        {[{ type: 'ALL' as const, label: '전체', n: data.length }, ...STORAGES.map((s) => ({ ...s, n: count(s.type) }))].map(
          (s) => (
            <button
              key={s.type}
              type="button"
              aria-pressed={filter === s.type}
              className={styles.seg}
              onClick={() => setFilter(s.type)}
            >
              {s.label} {s.n}
            </button>
          ),
        )}
      </div>

      {groups.length === 0 ? <p className={styles.none}>여기에 둔 재료가 없어요</p> : null}

      {groups.map((g) => (
        <section key={g.type}>
          <h2 className={styles.groupTitle}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={STORAGE_ICON[g.type]} />
            </svg>
            {g.label} <span className={styles.groupCount}>{g.items.length}</span>
          </h2>
          <ul className={styles.list}>
            {g.items.map((i) => (
              <li key={i.id}>
                <button type="button" className={styles.row} onClick={() => navigate(`/fridge/${i.id}`)}>
                {/* ponytail: 재료 사진이 데이터에 없어서 첫 글자로 대신한다. 사진이 생기면 여기서 바꾼다 */}
                <span className={styles.avatar} aria-hidden>
                  {i.name.slice(0, 1)}
                </span>
                <div className={styles.text}>
                  <p className={styles.name}>{i.name}</p>
                  <p className={styles.detail}>{ingredientDetail(i)}</p>
                </div>
                  <ExpiryBadge expiryDate={i.expiryDate} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <button type="button" className={styles.fab} onClick={() => navigate(ADD_PATH)}>
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <path d="M11 4.6v12.8M4.6 11h12.8" />
        </svg>
        재료 추가
      </button>

      {added ? (
        <div className={styles.toast} role="status">
          <span>
            {added.name}
            {josa(added.name, '을', '를')} 냉장고에 넣었어요
          </span>
          <button
            type="button"
            className={styles.toastUndo}
            onClick={() => {
              remove.mutate(added.id);
              setAdded(undefined);
            }}
          >
            되돌리기
          </button>
        </div>
      ) : null}
    </div>
  );
}
