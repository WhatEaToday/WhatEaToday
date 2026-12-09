import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ApiError } from '../api/http';
import { useIngredients, useSignup } from '../api/hooks';
import { PasswordField } from '../components/auth/PasswordField';
import { isEmail, returnTo } from '../lib/auth';
import { isBasicIngredient } from '../lib/basicIngredients';
import styles from '../components/auth/Auth.module.css';
import { Page } from '../components/layout/Page';
import { Button, TextField } from '../components/ui';

/** 회원가입 (A9, 피그마 71:352 · 이메일 중복 84:516). 지금 게스트 재료·장보기가 그대로 이어진다 (ADR-002) */
export default function SignupPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = returnTo(location.state); // 첫 화면이 넘겨 준 원래 주소(공유받은 레시피 등)
  const signup = useSignup();
  const fridge = useIngredients();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [tried, setTried] = useState(false);

  const emailBad = tried && !isEmail(email) ? '이메일 형식이 맞지 않아요' : undefined;
  const passwordBad = tried && password.length < 8 ? '8자 이상 적어 주세요' : undefined;
  const nicknameBad = tried && !nickname.trim() ? '닉네임을 적어 주세요' : undefined;
  // 409(이미 가입된 이메일)는 이메일 칸 아래, 나머지 서버 오류는 버튼 위
  const err = signup.error;
  const emailTaken = err instanceof ApiError && err.status === 409 ? err.message : undefined;
  // 기본 재료(처음부터 넣어 둔 것)는 "옮겨지는 재료"로 세지 않는다 (#70)
  const count = fridge.data?.filter((i) => !isBasicIngredient(i.name)).length ?? 0;

  return (
    <Page title="회원가입" back small>
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!isEmail(email) || password.length < 8 || !nickname.trim()) return;
          signup.mutate(
            { email: email.trim(), password, nickname: nickname.trim() },
            { onSuccess: () => navigate(from, { replace: true }) },
          );
        }}
      >
        <div>
          <h1 className={styles.title}>
            내 냉장고를
            <br />
            저장해 둘게요
          </h1>
          <p className={styles.sub}>지금까지 넣은 재료와 장보기 목록은 그대로 남아요</p>
        </div>
        {count > 0 ? <p className={styles.carry}>지금 냉장고 재료 {count}개가 그대로 옮겨져요</p> : null}
        <TextField
          label="이메일"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="example@email.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            signup.reset(); // 이메일을 고치면 '이미 가입된 이메일' 안내를 지운다
          }}
          error={emailBad ?? emailTaken}
        />
        <PasswordField
          label="비밀번호"
          autoComplete="new-password"
          placeholder="8자 이상"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordBad}
          hint="8자 이상 적어 주세요"
        />
        <TextField
          label="닉네임"
          autoComplete="nickname"
          placeholder="최대 12자"
          maxLength={12}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          error={nicknameBad}
          hint="홈 오른쪽 위에 보여요"
        />
        <div className={styles.bottom}>
          {err && !emailTaken ? (
            <p className={styles.formError} role="alert">
              {err.message}
            </p>
          ) : null}
          <Button type="submit" title="가입하기" block loading={signup.isPending} />
        </div>
      </form>
    </Page>
  );
}
