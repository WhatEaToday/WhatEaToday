import type { ReactNode } from 'react';
import styles from './EmptyState.module.css';

type Props = {
  /** 큰 그림 자리. 이모지나 <svg> */
  icon?: ReactNode;
  title: string;
  /** 줄바꿈(\n)이 그대로 보인다 */
  description?: string;
  /** 다음에 할 행동 버튼 (예: <Button title="재료 추가하기" block />) */
  action?: ReactNode;
};

/**
 * 비어 있을 때 보여 주는 안내.
 * 예: <EmptyState icon="🧊" title="냉장고가 비어 있어요" description="..." action={<Button ... />} />
 */
export function EmptyState({ icon, title, description, action }: Props) {
  return (
    <div className={styles.wrap}>
      {icon ? (
        <div className={styles.icon} aria-hidden>
          {icon}
        </div>
      ) : null}
      <h2 className={styles.title}>{title}</h2>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
