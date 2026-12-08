import { expiryLabel } from '../../lib/expiry';
import styles from './Badge.module.css';

export type BadgeTone = 'danger' | 'warning' | 'success' | 'neutral';

/**
 * 작은 꼬리표. 연한 바탕 + 진한 글자.
 * 예: <Badge tone="danger">🔥 대파 곧 상해요</Badge>
 */
export function Badge({ children, tone = 'neutral' }: { children: string; tone?: BadgeTone }) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}

/**
 * 유통기한 배지. 날짜만 넘기면 글자를 알아서 정한다 (예: D-1, 2일 지남, 기한 없음).
 * 색은 남은 날에 따라 바꾸지 않고 회색 하나 (피그마, 12-08 결정)
 * 예: <ExpiryBadge expiryDate={ingredient.expiryDate} />
 */
export function ExpiryBadge({ expiryDate, today }: { expiryDate: string | null; today?: string }) {
  return <Badge>{expiryLabel(expiryDate, today)}</Badge>;
}
