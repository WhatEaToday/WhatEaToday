import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { expiryLabel, expiryLevel, type ExpiryLevel } from '../../lib/expiry';
import { colors, fontSize, radius } from '../../theme/tokens';

export type BadgeTone = 'danger' | 'warning' | 'success' | 'neutral';

type Props = {
  children: string;
  /** danger: 빨강 / warning: 주황 / success: 초록 / neutral: 회색 */
  tone?: BadgeTone;
  style?: StyleProp<TextStyle>;
};

/**
 * 작은 꼬리표. 연한 바탕 + 진한 글자.
 * 예: <Badge tone="danger">🔥 대파 곧 상해요</Badge>
 */
export function Badge({ children, tone = 'neutral', style }: Props) {
  return (
    <Text style={[styles.badge, toneStyle[tone], style]} numberOfLines={1}>
      {children}
    </Text>
  );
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

const toneStyle = StyleSheet.create({
  danger: { backgroundColor: colors.dangerSoft, color: colors.danger },
  warning: { backgroundColor: colors.warningSoft, color: colors.warningText },
  success: { backgroundColor: colors.primarySoft, color: colors.primary },
  neutral: { backgroundColor: colors.surface, color: colors.textMuted },
});

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    fontSize: fontSize.caption,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
