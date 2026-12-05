import type { Recommendation } from '@whateatoday/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useIngredients, useRecommendations } from '../api/hooks';
import { Button, ErrorState, Loading } from '../components/ui';
import { expiryLabel, expiryLevel } from '../lib/expiry';
import { expiringSoon, josa } from '../lib/fridge';
import styles from './Home.module.css';

const QUICK = ['계란', '대파', '두부', '양파', '김치', '밥'];

/** 홈 (A6): 오늘의 추천 1개 + 곧 상하는 재료 + 이것도 만들 수 있어요. 냉장고가 비면 첫 재료 넣기 */
export default function HomePage() {
  const fridge = useIngredients();
  const recs = useRecommendations();
  const navigate = useNavigate();
  const [pick, setPick] = useState(0);

  if (fridge.isPending) return <Loading message="오늘 뭐 먹을지 고르는 중이에요" />;
  if (!fridge.data) return <ErrorState onRetry={() => fridge.refetch()} />;

  const header = (
    <header className={styles.header}>
      <img src="/favicon.svg" alt="" width={32} height={32} />
      <span className={styles.brand}>오늘 뭐 먹지</span>
    </header>
  );

  if (fridge.data.length === 0) {
    return (
      <div className={styles.page}>
        {header}
        <h1 className={styles.emptyTitle}>
          냉장고에
          <br />
          뭐가 있나요?
        </h1>
        <p className={styles.sub}>재료를 넣으면 지금 만들 수 있는 요리를 찾아 드려요</p>
        <Button title="첫 재료 넣기" block onClick={() => navigate('/fridge/add')} />
        <h2 className={styles.quickTitle}>눌러서 바로 넣기</h2>
        <div className={styles.chips}>
          {QUICK.map((name) => (
            <button key={name} type="button" className={styles.chip} onClick={() => navigate('/fridge/add', { state: { name } })}>
              {name} <span className={styles.plus}>+</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const soon = expiringSoon(fridge.data);
  const soonNames = new Set(soon.map((i) => i.name));
  const all: Recommendation[] = recs.data ? [...recs.data.readyNow, ...recs.data.almost] : [];
  const top = all.length > 0 ? all[pick % all.length] : undefined;
  const others = all.filter((r) => r !== top).slice(0, 3);

  return (
    <div className={styles.page}>
      {top ? (
        <section className={styles.hero}>
          <svg className={styles.watermark} width="260" height="260" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
            <path d="M4 11h16a8 8 0 0 1-16 0ZM10 8c0-1 1-1.2 1-2.2M14 8c0-1 1-1.2 1-2.2" />
          </svg>
          {header}
          <Hero item={top} soonNames={soonNames} />
        </section>
      ) : (
        <>
          {header}
          {/* 추천을 못 받으면 초록 판 자리에 이유를 보여 준다 (서버 붙이면 생김) */}
          {recs.isPending ? <Loading message="추천 요리를 고르는 중이에요" /> : null}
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
          <ul className={styles.soonList}>
            {soon.map((i) => {
              const level = expiryLevel(i.expiryDate);
              return (
                <li key={i.id}>
                  <button type="button" className={styles.soonItem} onClick={() => navigate(`/fridge/${i.id}`)}>
                    <span className={`${styles.circle} ${styles[level]}`} aria-hidden>
                      {i.name.slice(0, 1)}
                    </span>
                    <span className={styles.soonName}>{i.name}</span>
                    <span className={`${styles.soonDay} ${styles[level]}`}>{expiryLabel(i.expiryDate)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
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
              <li key={r.recipe.id}>
                <button type="button" className={styles.recipeRow} onClick={() => navigate(`/recipe/${r.recipe.id}`)}>
                  <Thumb item={r} />
                  <span className={styles.recipeText}>
                    <span className={styles.recipeTitle}>{r.recipe.title}</span>
                    <Ready item={r} />
                  </span>
                  <span className={styles.chevron} aria-hidden>
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function Hero({ item, soonNames }: { item: Recommendation; soonNames: Set<string> }) {
  const using = item.have.filter((n) => soonNames.has(n));
  return (
    <div className={styles.heroBody}>
      {using.length > 0 ? (
        <span className={styles.pill}>
          곧 상하는 {using.join('·')}
          {josa(using[using.length - 1], '을', '를')} 써요
        </span>
      ) : null}
      <h1 className={styles.heroTitle}>
        오늘은
        <br />
        {item.recipe.title} 어때요?
      </h1>
      <Ready item={item} light />
    </div>
  );
}

/** "✓ 재료 다 있어요" 또는 "돼지고기 없음" */
function Ready({ item, light }: { item: Recommendation; light?: boolean }) {
  if (item.missing.length === 0) {
    return <span className={light ? styles.readyLight : styles.ready}>✓ 재료 다 있어요</span>;
  }
  return <span className={styles.missing}>{item.missing.join(', ')} 없음</span>;
}

function Thumb({ item }: { item: Recommendation }) {
  if (item.recipe.imageUrl) return <img className={styles.thumb} src={item.recipe.imageUrl} alt="" />;
  return (
    <span className={styles.thumb} aria-hidden>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M4 11h16a8 8 0 0 1-16 0ZM10 8c0-1 1-1.2 1-2.2M14 8c0-1 1-1.2 1-2.2" />
      </svg>
    </span>
  );
}
