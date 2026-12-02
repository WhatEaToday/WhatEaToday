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

type ErrorStateProps = {
  /** 제목 */
  message?: string;
  /** 제목 아래 설명. 기본은 인터넷 연결 안내 (예: '레시피가 지워졌을 수 있어요') */
  description?: string;
  onRetry?: () => void;
};

/**
 * 불러오기 실패. 다시 시도 버튼 포함.
 * 예: if (isError) return <ErrorState onRetry={refetch} />
 *     <ErrorState message="레시피를 찾을 수 없어요" description="목록에서 다시 골라 주세요" />
 */
export function ErrorState({
  message = '불러오지 못했어요',
  description = '인터넷 연결을 확인하고 다시 시도해 주세요',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className={styles.center} role="alert">
      <span className={styles.icon} aria-hidden>
        ⚠️
      </span>
      <h2 className={styles.title}>{message}</h2>
      {description ? <p className={styles.message}>{description}</p> : null}
      {onRetry ? (
        <div className={styles.retry}>
          <Button title="다시 시도" variant="outline" block onClick={onRetry} />
        </div>
      ) : null}
    </div>
  );
}
