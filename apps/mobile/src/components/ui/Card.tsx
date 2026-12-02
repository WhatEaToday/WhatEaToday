import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, spacing } from '../../theme/tokens';

type Props = {
  children: ReactNode;
  /** 넣으면 누를 수 있는 카드가 된다 (요리 카드 → 레시피 상세) */
  onPress?: () => void;
  /** 화면 읽기 기능이 읽어 줄 설명. 누를 수 있는 카드면 꼭 넣는다 */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * 흰 바탕 + 회색 테두리 + 모서리 16 상자.
 * 홈의 재료 카드, 요리 카드에 쓴다.
 */
export function Card({ children, onPress, accessibilityLabel, style }: Props) {
  if (!onPress) {
    return <View style={[styles.card, style]}>{children}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md - 4,
  },
  pressed: { opacity: 0.7 },
});
