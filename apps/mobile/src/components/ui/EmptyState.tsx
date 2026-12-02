import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../../theme/tokens';

type Props = {
  /** 큰 그림 자리 (이모지). 예: '🧊' */
  icon?: string;
  title: string;
  description?: string;
  /** 다음에 할 행동 버튼 (예: <Button title="재료 추가하기" />) */
  action?: ReactNode;
};

/**
 * 비어 있을 때 보여 주는 안내.
 * 예: <EmptyState icon="🧊" title="냉장고가 비어 있어요" description="..." action={<Button ... />} />
 */
export function EmptyState({ icon, title, description, action }: Props) {
  return (
    <View style={styles.wrap}>
      {icon ? <Text style={styles.icon}>{icon}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.md, gap: spacing.sm },
  icon: { fontSize: 56, marginBottom: spacing.sm },
  title: { fontSize: fontSize.title, fontWeight: '700', color: colors.text, textAlign: 'center' },
  description: { fontSize: fontSize.body - 1, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  action: { alignSelf: 'stretch', marginTop: spacing.md },
});
