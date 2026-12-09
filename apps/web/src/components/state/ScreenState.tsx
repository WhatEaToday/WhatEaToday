import { TabIcon } from '../layout/TabIcon';
import { EmptyState, ErrorState, Loading } from '../ui';
import styles from './ScreenState.module.css';

// 추천·장보기의 빈 목록·불러오는 중·연결 오류 (피그마 287:372 ~ 287:753).
// 공통 컴포넌트(EmptyState, ErrorState, Loading)는 그대로 쓰고,
// 이모지 대신 피그마 아이콘을 넣고 화면 세로 가운데에 두는 것만 여기서 한다.

type EmptyProps = {
  icon: 'bowl' | 'bag';
  title: string;
  description: string;
  /** 위에 입력 줄이 있을 때 (장보기) 그만큼 높이를 줄인다 */
  underForm?: boolean;
};

/** 빈 목록: 탭 아이콘(회색 30)을 위에 */
export function ScreenEmpty({ icon, title, description, underForm }: EmptyProps) {
  return (
    <div className={`${styles.center} ${styles.empty} ${underForm ? styles.underForm : ''}`}>
      <span className={styles.icon} aria-hidden>
        <TabIcon name={icon} />
      </span>
      <EmptyState title={title} description={description} />
    </div>
  );
}

/** 연결 오류: ⚠️ 대신 빨간 느낌표 동그라미 */
export function ScreenError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={`${styles.center} ${styles.error}`}>
      <span className={`${styles.icon} ${styles.errorIcon}`} aria-hidden>
        <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="15" cy="15" r="10.625" />
          <path d="M15 10v5.625M15 20h.0125" />
        </svg>
      </span>
      <ErrorState message={message} onRetry={onRetry} />
    </div>
  );
}

export function ScreenLoading({ message }: { message: string }) {
  return (
    <div className={styles.center}>
      <Loading message={message} />
    </div>
  );
}
