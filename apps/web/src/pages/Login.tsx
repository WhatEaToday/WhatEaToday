import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useLogin } from '../api/hooks';
import { PasswordField } from '../components/auth/PasswordField';
import { isEmail, returnTo } from '../lib/auth';
import styles from '../components/auth/Auth.module.css';
import pageStyles from '../components/layout/Page.module.css';
import { Button, TextField } from '../components/ui';

/** 로그인 (A9, 피그마 71:314 · 틀렸을 때 74:779 · 잠겼을 때 84:571). 서버 메시지를 그대로 보여 준다 */
export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = returnTo(location.state); // 첫 화면이 넘겨 준 원래 주소(공유받은 레시피 등)
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const filled = email.trim() !== '' && password !== '';

  return (
    <div className={pageStyles.page}>
      <div className={styles.hero}>
        <button type="button" className={styles.heroBack} aria-label="뒤로 가기" onClick={() => navigate(-1)}>
          <svg width="22" height="22" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M17.5 6 9.5 14l8 8" />
          </svg>
        </button>
        <img className={styles.heroIcon} src="/favicon.svg" alt="" />
      </div>

      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!isEmail(email)) return setEmailError('이메일 형식이 맞지 않아요');
          setEmailError(undefined);
          login.mutate({ email: email.trim(), password }, { onSuccess: () => navigate(from, { replace: true }) });
        }}
      >
        <div>
          <h1 className={styles.title}>다시 오셨네요</h1>
          <p className={styles.sub}>로그인하면 다른 기기에서도 내 냉장고를 볼 수 있어요</p>
        </div>
        <TextField
          label="이메일"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="example@email.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            login.reset(); // 고치기 시작하면 서버 오류를 지운다
          }}
          error={emailError}
        />
        <PasswordField
          label="비밀번호"
          autoComplete="current-password"
          placeholder="비밀번호"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            login.reset();
          }}
          error={login.isError ? login.error.message : undefined}
        />
        <p className={styles.switch}>
          처음 오셨나요?
          <Link to="/signup" replace state={location.state}>
            회원가입
          </Link>
        </p>
        <div className={styles.bottom}>
          <Button type="submit" title="로그인" block disabled={!filled} loading={login.isPending} />
        </div>
      </form>
    </div>
  );
}
