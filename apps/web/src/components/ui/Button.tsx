import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  title: string;
  /**
   * primary: 초록 버튼 (재료 추가하기, 저장, 로그인)
   * outline: 초록 테두리 버튼 (부족한 재료 장보기에 담기)
   * ghost: 회색 테두리 버튼 (홈의 로그인)
   * danger: 빨간 버튼 (삭제 확인)
   */
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  /** md: 높이 52 (화면 아래 큰 버튼) / sm: 높이 34 (홈 오른쪽 위 로그인·회원가입) */
  size?: 'md' | 'sm';
  /** 저장 중일 때 글자 대신 도는 표시, 누를 수 없음 */
  loading?: boolean;
  /** 제목 앞에 붙는 글자나 이모지 (예: '＋', '🛒') */
  icon?: string;
  /** 가로로 꽉 채우기 */
  block?: boolean;
};

/**
 * 버튼. 화면에서 <button>을 따로 꾸미지 말고 이걸 쓴다.
 * 예: <Button title="재료 추가하기" icon="＋" block onClick={open} />
 */
export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading,
  icon,
  block,
  disabled,
  type = 'button',
  className,
  ...rest
}: Props) {
  const classes = [styles.button, styles[size], styles[variant], block && styles.block, className]
    .filter(Boolean)
    .join(' ');
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={loading ? title : undefined}
      {...rest}
    >
      {loading ? (
        <span className={styles.spinner} aria-hidden />
      ) : (
        <>
          {icon ? <span aria-hidden>{icon}</span> : null}
          {title}
        </>
      )}
    </button>
  );
}
