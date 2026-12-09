import { Link, Navigate, useNavigate } from 'react-router';
import { useIngredients, useLogout, useMe, useShoppingItems } from '../api/hooks';
import { Page } from '../components/layout/Page';
import { Button, Loading } from '../components/ui';
import { expiringSoon } from '../lib/fridge';
import styles from './MyPage.module.css';

/** 마이 페이지 (A9, 피그마 283:375). 홈 오른쪽 위 프로필을 누르면 온다. 게스트면 홈으로 */
export default function MyPage() {
  const navigate = useNavigate();
  const me = useMe();
  const fridge = useIngredients();
  const shopping = useShoppingItems();
  const logout = useLogout();

  if (me.isPending) return <Loading />;
  // 게스트(또는 방금 로그아웃)면 홈으로. 홈 오른쪽 위에 로그인 버튼이 있다
  if (!me.data?.email) return <Navigate to="/" replace />;

  const { nickname, email } = me.data;
  const stats = [
    { label: '냉장고 재료', value: fridge.data?.length },
    { label: '곧 상하는 재료', value: fridge.data && expiringSoon(fridge.data).length, warn: true },
    { label: '장보기', value: shopping.data?.filter((i) => !i.checked).length },
  ];

  return (
    <div className={styles.screen}>
      <Page title="마이 페이지" back>
        <section className={styles.card}>
          <div className={styles.profile}>
            <span className={styles.avatar} aria-hidden>
              {nickname.slice(0, 1)}
            </span>
            <div className={styles.who}>
              <h2 className={styles.name}>{nickname}</h2>
              <p className={styles.email}>{email}</p>
            </div>
          </div>
        </section>

        <section className={`${styles.card} ${styles.stats}`}>
          {stats.map((s) => (
            <div key={s.label} className={styles.stat}>
              <strong className={s.warn && s.value ? styles.warn : undefined}>{s.value ?? '–'}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </section>

        <nav className={`${styles.card} ${styles.links}`}>
          <Link to="/fridge">내 냉장고</Link>
          <Link to="/shopping">장보기 목록</Link>
        </nav>

        <Button
          title="로그아웃"
          variant="outline"
          block
          loading={logout.isPending}
          onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/', { replace: true }) })}
        />
        <p className={styles.note}>
          로그아웃해도 넣어 둔 재료는 계정에 그대로 남아 있어요.
          <br />
          다시 로그인하면 이어서 볼 수 있어요.
        </p>
      </Page>
    </div>
  );
}
