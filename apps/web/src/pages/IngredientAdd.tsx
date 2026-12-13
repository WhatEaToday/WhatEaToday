import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAddIngredient, useIngredientMasters } from '../api/hooks';
import { IngredientForm } from '../components/fridge/IngredientForm';
import { Page } from '../components/layout/Page';
import { IngredientPhoto, Loading } from '../components/ui';
import { isBasicIngredient } from '../lib/basicIngredients';
import { todayString } from '../lib/expiry';
import { addDays, josa, shelfLabel } from '../lib/fridge';
import { INGREDIENT_KINDS } from '../lib/ingredientKinds';
import styles from './Ingredient.module.css';

const FREQUENT = ['계란', '두부', '양파', '김치', '밥'];

/** 검색어 부분만 초록으로 */
function Highlight({ text, q }: { text: string; q: string }) {
  const at = text.indexOf(q);
  if (!q || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className={styles.mark}>{q}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

/** 재료 추가 (A5): 이름 검색 → 수량·보관·유통기한 → 냉장고에 넣기 */
export default function IngredientAddPage() {
  const [q, setQ] = useState('');
  // 홈의 "눌러서 바로 넣기"에서 오면 이름을 고른 채로 시작한다
  const location = useLocation();
  const [name, setName] = useState<string | null>((location.state as { name?: string } | null)?.name ?? null);
  const query = q.trim();
  // ponytail: 글자마다 검색한다. 서버가 느리면 잠깐 기다렸다 검색(디바운스)으로 바꾼다.
  const masters = useIngredientMasters(query);
  // 고른 재료의 마스터 (보통 보관 일수로 유통기한 기본값을 채운다). 자주 넣는 재료·홈에서 와도 이름으로 찾는다
  const picked = useIngredientMasters(name ?? '');
  const add = useAddIngredient();
  const navigate = useNavigate();

  if (name) {
    // 폼은 처음 값만 쓰니까, 마스터를 다 불러온 뒤 그린다 (실패해도 기본값 없이 그린다)
    if (picked.isPending) {
      return (
        <Page title="재료 추가" back small>
          <Loading />
        </Page>
      );
    }
    const shelfDays = picked.data?.find((m) => m.name === name || m.aliases.includes(name))?.shelfDays ?? null;
    return (
      <Page title="재료 추가" back small>
        <IngredientForm
          initial={{ quantity: 1, unit: '개', storage: 'FRIDGE', expiryDate: shelfDays ? addDays(todayString(), shelfDays) : null }}
          shelfDays={shelfDays}
          submitLabel="냉장고에 넣기"
          saving={add.isPending}
          error={add.isError ? '넣지 못했어요. 다시 눌러 주세요' : undefined}
          onSubmit={(v) =>
            add.mutate(
              { name, ...v },
              { onSuccess: (item) => navigate('/fridge', { replace: true, state: { added: { id: item.id, name: item.name } } }) },
            )
          }
        >
          <div className={styles.picked}>
            <span className={styles.avatar} aria-hidden>
              <IngredientPhoto name={name} />
            </span>
            <div className={styles.pickedText}>
              <p className={styles.pickedName}>{name}</p>
              {shelfDays ? <p className={styles.muted}>보통 {shelfLabel(shelfDays)} 보관 · 아래를 미리 채웠어요</p> : null}
            </div>
            <button type="button" className={styles.textButton} onClick={() => setName(null)}>
              바꾸기
            </button>
          </div>
        </IngredientForm>
      </Page>
    );
  }

  const results = query ? (masters.data ?? []) : [];
  // 표준 이름이나 별칭과 똑같이 적었으면 '그대로 쓰기'는 필요 없다
  const exact = results.some((m) => m.name === query || m.aliases.includes(query));
  // "버섯"처럼 종류가 여럿인 이름이면 엔터·'그대로 쓰기' 대신 종류를 고르게 한다 (#114). 종류를 못 불러오면 그대로 넣을 수 있다
  const kinds = INGREDIENT_KINDS.get(query);
  const pickKind = kinds !== undefined && (masters.isPending || results.some((m) => kinds.includes(m.name)));

  return (
    <Page title="재료 추가" back small>
      <div className={styles.search}>
        <svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM18.3 18.3l-3.8-3.8" />
        </svg>
        <input
          autoFocus
          type="search"
          placeholder="재료 이름을 적어 주세요"
          aria-label="재료 이름"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && query && !pickKind) setName(results[0]?.name ?? query);
          }}
        />
        {q ? (
          <button type="button" className={styles.clear} aria-label="지우기" onClick={() => setQ('')}>
            ×
          </button>
        ) : null}
      </div>

      {/* 소금·고추장 같은 양념은 기본재료 화면에서 넣는다 (수량·유통기한 없이) */}
      {isBasicIngredient(query) && query !== '물' ? (
        <button type="button" className={styles.basicHint} onClick={() => navigate('/fridge/basics')}>
          {query}{josa(query, '은', '는')} 기본재료예요 · 기본재료에서 넣기 ›
        </button>
      ) : null}

      {query && masters.isError ? (
        <div className={styles.noResult} role="alert">
          <p className={styles.noResultTitle}>목록을 불러오지 못했어요</p>
          <p className={styles.muted}>적은 이름 그대로 넣을 수 있어요</p>
          <button type="button" className={styles.useAsIs} onClick={() => setName(query)}>
            ‘{query}’ 그대로 쓰기
          </button>
        </div>
      ) : null}

      {query && masters.isSuccess && results.length === 0 ? (
        <div className={styles.noResult}>
          {/* 피그마: 돋보기 동그라미 */}
          <span className={styles.noResultIcon} aria-hidden>
            <svg width="24" height="24" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM18.3 18.3l-3.8-3.8" />
            </svg>
          </span>
          <p className={styles.noResultTitle}>‘{query}’{josa(query, '은', '는')} 목록에 없어요</p>
          <p className={styles.muted}>목록에 없어도 그대로 넣을 수 있어요</p>
          <button type="button" className={styles.useAsIs} onClick={() => setName(query)}>
            ‘{query}’ 그대로 쓰기
          </button>
        </div>
      ) : null}

      {pickKind && results.length > 0 ? <p className={styles.sectionLabel}>{query}{josa(query, '은', '는')} 종류를 골라 주세요</p> : null}

      {results.length > 0 ? (
        <ul className={styles.results}>
          {results.map((m) => {
            // 별칭으로 찾았으면 별칭을 보여 주고, 표준 이름으로 저장된다고 알려 준다 (달걀 → 계란)
            const alias = m.name.includes(query) ? null : m.aliases.find((a) => a.includes(query));
            return (
              <li key={m.id}>
                <button type="button" className={styles.result} onClick={() => setName(m.name)}>
                  <span className={styles.avatar} aria-hidden>
                    <IngredientPhoto name={m.name} />
                  </span>
                  <span className={styles.resultText}>
                    <span className={styles.resultName}>
                      <Highlight text={alias ?? m.name} q={query} />
                    </span>
                    <span className={styles.muted}>
                      {alias ? `‘${m.name}’${josa(m.name, '으로', '로')} 저장돼요` : m.shelfDays ? `${m.category} · 보통 ${shelfLabel(m.shelfDays)} 보관` : m.category}
                    </span>
                  </span>
                  <svg className={styles.chevron} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.67" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m7.5 4 6 6-6 6" />
                  </svg>
                </button>
              </li>
            );
          })}
          {!exact && !pickKind ? (
            <li>
              <button type="button" className={styles.result} onClick={() => setName(query)}>
                <span className={`${styles.avatar} ${styles.plus}`} aria-hidden>
                  ＋
                </span>
                <span className={styles.useAsIsText}>‘{query}’ 그대로 쓰기</span>
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}

      <h2 className={styles.sectionLabel}>자주 넣는 재료</h2>
      <div className={`${styles.chips} ${styles.scrollRow}`}>
        {FREQUENT.map((n) => (
          <button key={n} type="button" className={styles.chip} onClick={() => setName(n)}>
            <span className={styles.chipAvatar} aria-hidden>
              <IngredientPhoto name={n} />
            </span>
            {n}
          </button>
        ))}
      </div>
    </Page>
  );
}
