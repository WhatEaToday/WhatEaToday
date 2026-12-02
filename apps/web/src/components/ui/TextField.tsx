import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import styles from './TextField.module.css';

type Props = InputHTMLAttributes<HTMLInputElement> & {
  /** 입력창 위 회색 제목 (재료 이름, 이메일 …) */
  label?: string;
  /** 있으면 빨간 테두리 + 아래 빨간 글씨 */
  error?: string;
  /** 오류가 없을 때 아래 회색 안내 (예: 8자 이상) */
  hint?: string;
  /** 입력창 오른쪽 끝에 넣을 것 (예: 비밀번호 '보기' 버튼) */
  right?: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

/**
 * 입력창. 누르면 초록 테두리, 오류면 빨간 테두리.
 * <input>의 속성(value, onChange, type, placeholder …)을 그대로 넘길 수 있다.
 * 예: <TextField label="이메일" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={emailError} />
 */
export function TextField({ label, error, hint, right, id, className, ...input }: Props) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  return (
    <div className={[styles.wrap, error && styles.error, className].filter(Boolean).join(' ')}>
      {label ? (
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      ) : null}
      <div className={styles.box}>
        <input
          id={inputId}
          className={styles.input}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          {...input}
        />
        {right}
      </div>
      {error ? (
        <p id={messageId} className={styles.errorMessage} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className={styles.message}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
