import { EmptyState, ErrorState, Loading } from '../ui';
import styles from './ScreenState.module.css';

// 추천·장보기의 빈 목록·불러오는 중·연결 오류 (피그마 287:372 ~ 287:753).
// 공통 컴포넌트(EmptyState, ErrorState, Loading)는 그대로 쓰고,
// 화면 세로 가운데 배치와 피그마와 다른 몇 군데(글자 크기, 오류 아이콘, 다시 시도 버튼)만 여기서 맞춘다.

type EmptyProps = {
  icon: string;
  title: string;
  description: string;
  /** 위에 입력 줄이 있을 때 (장보기) 그만큼 높이를 줄인다 */
  underForm?: boolean;
};

export function ScreenEmpty({ underForm, ...props }: EmptyProps) {
  return (
    <div className={`${styles.center} ${styles.empty} ${underForm ? styles.underForm : ''}`}>
      <EmptyState {...props} />
    </div>
  );
}

/** 연결 오류: ⚠️ 대신 회색 동그라미 안 빨간 느낌표 (피그마 icon/오류) */
export function ScreenError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={`${styles.center} ${styles.error}`}>
      <span className={styles.errorIcon} aria-hidden>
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
