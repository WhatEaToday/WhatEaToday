import { expiryLabel, expiryLevel, type ExpiryLevel } from '../../lib/expiry';
import styles from './Badge.module.css';

export type BadgeTone = 'danger' | 'warning' | 'success' | 'neutral';

/**
 * 작은 꼬리표. 연한 바탕 + 진한 글자.
 * 예: <Badge tone="danger">🔥 대파 곧 상해요</Badge>
 */
export function Badge({ children, tone = 'neutral' }: { children: string; tone?: BadgeTone }) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}

const LEVEL_TONE: Record<ExpiryLevel, BadgeTone> = {
  expired: 'neutral',
  soon: 'danger',
  warning: 'warning',
  ok: 'success',
  none: 'neutral',
};

/**
 * 유통기한 배지. 날짜만 넘기면 글자와 색을 알아서 정한다.
 * D-0~1 빨강, D-2~3 주황, D-4 이상 초록, 기한 없음·지남 회색
 * 예: <ExpiryBadge expiryDate={ingredient.expiryDate} />
 */
export function ExpiryBadge({ expiryDate, today }: { expiryDate: string | null; today?: string }) {
  return <Badge tone={LEVEL_TONE[expiryLevel(expiryDate, today)]}>{expiryLabel(expiryDate, today)}</Badge>;
}
