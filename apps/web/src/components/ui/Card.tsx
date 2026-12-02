import type { ReactNode } from 'react';
import styles from './Card.module.css';

type Props = {
  children: ReactNode;
  /** 넣으면 누를 수 있는 카드가 된다 (요리 카드 → 레시피 상세) */
  onClick?: () => void;
  /** 화면 읽기 기능이 읽어 줄 설명. 누를 수 있는 카드면 꼭 넣는다 */
  label?: string;
  className?: string;
};

/**
 * 흰 바탕 + 회색 테두리 + 모서리 16 상자.
 * 홈의 재료 카드, 요리 카드에 쓴다.
 */
export function Card({ children, onClick, label, className }: Props) {
  if (!onClick) {
    return <div className={[styles.card, className].filter(Boolean).join(' ')}>{children}</div>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={[styles.card, styles.pressable, className].filter(Boolean).join(' ')}
    >
      {children}
    </button>
  );
}
