import { Navigate, useLocation, useNavigate } from 'react-router';
import { hasStarted, startAsGuest } from '../api/http';
import authStyles from '../components/auth/Auth.module.css';
import pageStyles from '../components/layout/Page.module.css';
import { Button } from '../components/ui';
import { returnTo } from '../lib/auth';
import styles from './Welcome.module.css';

/**
 * 첫 화면: 게스트로 시작 / 회원가입 / 로그인 (2026-12-09, ADR-002 개정).
 * 게스트는 이 브라우저에만 저장돼서 다른 기기·카카오톡 안 브라우저·아이폰에서 7일 안 쓰면 못 찾는다. 그걸 알고 고르게 한다
 */
export default function WelcomePage() {
  const navigate = useNavigate();
  // 공유받은 주소로 들어왔으면 StartGate가 넘겨 준 원래 주소
  const from = returnTo(useLocation().state);
  if (hasStarted()) return <Navigate to={from} replace />;

  return (
    <main className={pageStyles.page}>
      <div className={authStyles.hero}>
        <img className={authStyles.heroIcon} src="/favicon.svg" alt="" />
      </div>
      <div className={styles.body}>
        <div>
          <h1 className={authStyles.title}>오늘 뭐 먹지</h1>
          <p className={authStyles.sub}>냉장고에 있는 재료로 오늘 만들 요리를 찾아 드려요</p>
        </div>
        <div className={styles.actions}>
          <Button
            title="게스트로 시작하기"
            block
            aria-describedby="guest-note"
            onClick={() => {
              startAsGuest();
              navigate(from, { replace: true });
            }}
          />
          <p id="guest-note" className={styles.note}>
            게스트는 이 기기에만 저장돼요. 다른 기기에서도 보려면 가입해 주세요
          </p>
          <Button title="회원가입하고 시작하기" variant="outline" block onClick={() => navigate('/signup', { state: { from } })} />
          <Button title="이미 계정이 있어요 · 로그인" variant="ghost" block onClick={() => navigate('/login', { state: { from } })} />
        </div>
      </div>
    </main>
  );
}
