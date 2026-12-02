import { Button } from './Button';
import styles from './Loading.module.css';

/** 불러오는 중. 가운데에 도는 표시 */
export function Loading({ message }: { message?: string }) {
  return (
    <div className={styles.center} role="status" aria-label={message ?? '불러오는 중'}>
      <span className={styles.spinner} aria-hidden />
      {message ? <p className={styles.message}>{message}</p> : null}
    </div>
  );
}

/**
 * 불러오기 실패. 다시 시도 버튼 포함.
 * 예: if (isError) return <ErrorState onRetry={refetch} />
 */
export function ErrorState({ message = '불러오지 못했어요', onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className={styles.center} role="alert">
      <span className={styles.icon} aria-hidden>
        ⚠️
      </span>
      <h2 className={styles.title}>{message}</h2>
      <p className={styles.message}>인터넷 연결을 확인하고 다시 시도해 주세요</p>
      {onRetry ? (
        <div className={styles.retry}>
          <Button title="다시 시도" variant="outline" block onClick={onRetry} />
        </div>
      ) : null}
    </div>
  );
}
