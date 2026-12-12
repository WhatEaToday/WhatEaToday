import type { Ingredient, Recommendation } from '@whateatoday/shared';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAddIngredient, useDeleteIngredient, useIngredients, useMe, useRecommendations } from '../api/hooks';
import { RecipeRow } from '../components/recipe/RecipeRow';
import { Button, ErrorState, IngredientPhoto, Toast } from '../components/ui';
import { expiringSoon, josa, soonTable } from '../lib/fridge';
import { isBasicItem } from '../lib/basicIngredients';
import styles from './Home.module.css';

const QUICK = ['계란', '대파', '두부', '양파', '김치', '밥'];

/** 홈 (A6): 오늘의 추천 1개 + 곧 상하는 재료 + 이것도 만들 수 있어요. 냉장고가 비면 첫 재료 넣기 */
export default function HomePage() {
  const fridge = useIngredients();
  const recs = useRecommendations();
  const me = useMe();
  const navigate = useNavigate();
  const [pick, setPick] = useState(0);
  const remove = useDeleteIngredient();
  const add = useAddIngredient();
  // 상한 재료를 ✕로 지우면 "애호박을 지웠어요 · 되돌리기" (되돌리면 같은 내용으로 다시 넣는다)
  const [thrown, setThrown] = useState<Ingredient>();

  const header = (
    <header className={styles.header}>
      <img src="/favicon.svg" alt="" width={32} height={32} />
      <span className={styles.brand}>오늘 뭐 먹지</span>
      {/* 오른쪽 위: 게스트면 로그인, 가입했으면 프로필 → 마이 페이지 (A9, 피그마 70:4 · 84:253) */}
      {me.data?.email ? (
        <Link to="/me" className={styles.account}>
          <span className={styles.accountAvatar} aria-hidden>
            {me.data.nickname.slice(0, 1)}
          </span>
          {me.data.nickname}
        </Link>
      ) : me.isSuccess ? (
        <Link to="/login" className={styles.account}>
          로그인
        </Link>
      ) : null}
    </header>
  );

  // 피그마 '홈 · 불러오는 중': 회색 뼈대 화면 (냉장고나 추천을 아직 받는 중)
  if (fridge.isPending || (fridge.data?.length && recs.isPending)) {
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.skeleton} role="status" aria-label="오늘 뭐 먹을지 고르는 중이에요">
          <div className={styles.skHero} />
          <div className={styles.skLine} style={{ width: 220, height: 28 }} />
          <div className={styles.skLine} style={{ width: 140, height: 16 }} />
          <div className={styles.skButton} />
          <div className={styles.skLine} style={{ width: 120, height: 22, marginTop: 16 }} />
          {/* 곧 상하는 재료 표 자리: 오늘·내일·상한 것 3줄 */}
          <div className={styles.skTable}>
            {[
              [40, 64, 48],
              [40, 56],
              [48, 72],
            ].map(([label, ...items], i) => (
              <div key={i} className={styles.skTableRow}>
                <span className={styles.skLabel}>
                  <span className={styles.skLine} style={{ width: label, height: 16 }} />
                </span>
                {items.map((w, j) => (
                  <span key={j} className={styles.skLine} style={{ width: w, height: 16 }} />
                ))}
              </div>
            ))}
          </div>
          {[0, 1].map((i) => (
            <div key={i} className={styles.skRow}>
              <span className={styles.skThumb} />
              <span className={styles.skText}>
                <span className={styles.skLine} style={{ width: 140, height: 16 }} />
                <span className={styles.skLine} style={{ width: 96, height: 12 }} />
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (!fridge.data) return <ErrorState onRetry={() => fridge.refetch()} />;

  // 기본재료(소금 등)만 있으면 아직 재료를 안 넣은 것으로 본다
  if (fridge.data.every(isBasicItem)) {
    // 피그마 '홈 · 냉장고 비었을 때' (12-11): 냉장고 그림 + 첫 재료 넣기 + 눌러서 바로 넣기
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden>
            <svg width="40" height="40" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5.6 2.25h6.8a1.5 1.5 0 0 1 1.5 1.5v10.5a1.5 1.5 0 0 1-1.5 1.5H5.6a1.5 1.5 0 0 1-1.5-1.5V3.75a1.5 1.5 0 0 1 1.5-1.5ZM4.1 7.5h9.8M6.75 4.5v1.1M6.75 9.75V12" />
            </svg>
          </span>
          <h1 className={styles.emptyTitle}>냉장고가 비었어요</h1>
          <p className={styles.sub}>재료를 넣으면 지금 만들 수 있는 요리를 찾아 드려요</p>
        </div>
        <Button title="첫 재료 넣기" block onClick={() => navigate('/fridge/add')} />
        <h2 className={styles.quickTitle}>눌러서 바로 넣기</h2>
        <div className={styles.chips}>
          {QUICK.map((name) => (
            <button key={name} type="button" className={styles.chip} onClick={() => navigate('/fridge/add', { state: { name } })}>
              <span className={styles.chipAvatar} aria-hidden>
                <IngredientPhoto name={name} />
              </span>
              {name} <span className={styles.plus}>+</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const soon = expiringSoon(fridge.data);
  const table = soonTable(fridge.data);
  const all: Recommendation[] = recs.data ? [...recs.data.readyNow, ...recs.data.almost] : [];
  const top = all.length > 0 ? all[pick % all.length] : undefined;
  const others = all.filter((r) => r !== top).slice(0, 3);

  return (
    <div className={styles.page}>
      {top ? (
        <section
          className={`${styles.hero} ${top.recipe.imageUrl ? styles.photo : ''}`}
          style={top.recipe.imageUrl ? { backgroundImage: `url("${top.recipe.imageUrl}")` } : undefined}
        >
          <svg className={styles.watermark} width="260" height="260" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
            <path d="M4 11h16a8 8 0 0 1-16 0ZM10 8c0-1 1-1.2 1-2.2M14 8c0-1 1-1.2 1-2.2" />
          </svg>
          {header}
          <Hero item={top} />
        </section>
      ) : (
        <>
          {header}
          {/* 추천을 못 받으면 초록 판 자리에 이유를 보여 준다 (서버 붙이면 생김) */}
          {recs.isError ? <ErrorState message="추천을 불러오지 못했어요" onRetry={() => recs.refetch()} /> : null}
          {recs.isSuccess ? (
            <div className={styles.noRecipe}>
              <p className={styles.noRecipeTitle}>지금 재료로 만들 요리가 아직 없어요</p>
              <p className={styles.noRecipeSub}>재료를 몇 개 더 넣으면 찾아 드릴게요</p>
              <Button title="재료 더 넣기" variant="outline" onClick={() => navigate('/fridge/add')} />
            </div>
          ) : null}
        </>
      )}
      {top ? (
        <div className={styles.heroActions}>
          <Button title="레시피 보기" block onClick={() => navigate(`/recipe/${top.recipe.id}`)} />
          {all.length > 1 ? (
            <button type="button" className={styles.refresh} aria-label="다른 요리 추천" onClick={() => setPick((p) => p + 1)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" />
              </svg>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* 곧 상하는 재료: 오늘 / 내일 / 상한 것 표. 가로선만, 옆으로 넘긴다 (피그마 12-11) */}
      {soon.length > 0 ? (
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>
              곧 상하는 재료 <span className={styles.count}>{soon.length}</span>
            </h2>
            <button type="button" className={styles.more} onClick={() => navigate('/fridge')}>
              냉장고 보기
            </button>
          </div>
          <div className={styles.table}>
            {(
              [
                ['오늘', table.today],
                ['내일', table.tomorrow],
              ] as const
            ).map(([label, items]) =>
              items.length > 0 ? (
                <div key={label} className={styles.tableRow}>
                  <span className={styles.tableLabel}>{label}</span>
                  <ul className={styles.tableItems}>
                    {items.map((i) => (
                      <li key={i.id}>
                        <button type="button" className={styles.soonItem} onClick={() => navigate(`/fridge/${i.id}`)}>
                          {i.name} <span className={styles.qty}>{`${i.quantity}${i.unit}`}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
            {table.spoiled.length > 0 ? (
              <div className={styles.tableRow}>
                <span className={styles.tableLabel}>상한 것</span>
                <ul className={styles.tableItems}>
                  {table.spoiled.map((i) => (
                    <li key={i.id} className={styles.spoiled}>
                      <button type="button" className={styles.soonItem} onClick={() => navigate(`/fridge/${i.id}`)}>
                        {i.name} <span className={styles.qty}>{`${i.quantity}${i.unit}`}</span>
                      </button>
                      <button
                        type="button"
                        className={styles.throw}
                        aria-label={`${i.name} 지우기`}
                        onClick={() => remove.mutate(i.id, { onSuccess: () => setThrown(i) })}
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                          <path d="m3.5 3.5 7 7M10.5 3.5l-7 7" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {others.length > 0 ? (
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>이것도 만들 수 있어요</h2>
            <button type="button" className={styles.more} onClick={() => navigate('/recommend')}>
              전체 보기
            </button>
          </div>
          <ul className={styles.recipeList}>
            {others.map((r) => (
              <RecipeRow key={r.recipe.id} item={r} badge={false} />
            ))}
          </ul>
        </section>
      ) : null}

      {thrown ? (
        <Toast
          key={thrown.id}
          message={`${thrown.name}${josa(thrown.name, '을', '를')} 지웠어요`}
          icon={<IngredientPhoto name={thrown.name} />}
          action={{
            label: '되돌리기',
            onClick: () =>
              add.mutate({ name: thrown.name, quantity: thrown.quantity, unit: thrown.unit, storage: thrown.storage, expiryDate: thrown.expiryDate }),
          }}
          onClose={() => setThrown(undefined)}
        />
      ) : null}
    </div>
  );
}

function Hero({ item }: { item: Recommendation }) {
  return (
    <div className={styles.heroBody}>
      <h1 className={styles.heroTitle}>
        오늘은
        <br />
        {item.recipe.title} 어때요?
      </h1>
      <Ready item={item} />
    </div>
  );
}

/** 오늘의 추천 판: "✓ 재료 다 있어요" 또는 "✕ 재료 N개 부족해요" (피그마) */
function Ready({ item }: { item: Recommendation }) {
  if (item.missing.length === 0) return <span className={styles.readyLight}>✓ 재료 다 있어요</span>;
  return <span className={styles.missing}>✕ 재료 {item.missing.length}개 부족해요</span>;
}
