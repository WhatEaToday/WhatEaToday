import type { StorageType } from '@whateatoday/shared';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useDeleteIngredient, useIngredients } from '../api/hooks';
import { Button, EmptyState, ErrorState, ExpiryBadge, Loading } from '../components/ui';
import { expiryLabel, todayString } from '../lib/expiry';
import { expiringSoon, ingredientDetail, josa, monthDay, soonTitle, sortByExpiry, STORAGE_ICON, STORAGES } from '../lib/fridge';
import styles from './Fridge.module.css';

const ADD_PATH = '/fridge/add';

export default function FridgePage() {
  const { data, isPending, isError, refetch } = useIngredients();
  const [filter, setFilter] = useState<StorageType | 'ALL'>('ALL');
  // 오른쪽 위 돋보기: null이면 닫힘, 문자열이면 이름으로 거른다
  const [search, setSearch] = useState<string | null>(null);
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
      <div>
        <h1 className={styles.title}>내 냉장고</h1>
        <p className={styles.sub}>
          재료 {data.length}개 · 오늘 {monthDay(todayString())}
        </p>
      </div>
      {data.length > 0 ? (
        <button
          type="button"
          className={styles.searchButton}
          aria-label={search === null ? '냉장고에서 찾기' : '찾기 닫기'}
          aria-expanded={search !== null}
          onClick={() => setSearch(search === null ? '' : null)}
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.83" strokeLinecap="round" aria-hidden>
            <path d="M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM18.3 18.3l-3.8-3.8" />
          </svg>
        </button>
      ) : null}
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
          {/* ponytail: 재료 사진이 데이터에 없어서 첫 글자. 사진이 생기면 여기서 바꾼다 */}
          <span className={styles.alertAvatars} aria-hidden>
            {soon.slice(0, 2).map((i) => (
              <span key={i.id} className={styles.alertAvatar}>
                {i.name.slice(0, 1)}
              </span>
            ))}
          </span>
          <div className={styles.alertText}>
            <p className={styles.alertTitle}>{soonTitle(soon.slice(0, 3))}</p>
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

      <button type="button" className={styles.fab} aria-label="재료 추가" onClick={() => navigate(ADD_PATH)}>
        <svg width="28" height="28" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" aria-hidden>
          <path d="M11 4.6v12.8M4.6 11h12.8" />
        </svg>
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
