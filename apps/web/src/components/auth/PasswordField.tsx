import { useState, type ComponentProps } from 'react';
import { TextField } from '../ui';
import styles from './Auth.module.css';

/** 비밀번호 입력 + 오른쪽 눈 버튼(보기·숨기기). 피그마 로그인 71:314 */
export function PasswordField(props: Omit<ComponentProps<typeof TextField>, 'type' | 'right'>) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      {...props}
      type={show ? 'text' : 'password'}
      right={
        <button
          type="button"
          className={styles.eye}
          aria-label={show ? '비밀번호 숨기기' : '비밀번호 보기'}
          aria-pressed={show}
          onClick={() => setShow(!show)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {show ? null : <path d="M4 4l16 16" />}
          </svg>
        </button>
      }
    />
  );
}

