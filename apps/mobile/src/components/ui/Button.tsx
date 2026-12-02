import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fontSize, size, spacing } from '../../theme/tokens';

type Props = {
  title: string;
  onPress?: () => void;
  /**
   * primary: 초록 버튼 (재료 추가하기, 저장, 로그인)
   * outline: 초록 테두리 버튼 (부족한 재료 장보기에 담기)
   * ghost: 테두리만 있는 작은 회색 버튼 (홈의 로그인)
   */
  variant?: 'primary' | 'outline' | 'ghost';
  /** md: 높이 52 (화면 아래 큰 버튼) / sm: 높이 34 (홈 오른쪽 위 로그인·회원가입) */
  size?: 'md' | 'sm';
  disabled?: boolean;
  /** 저장 중일 때 글자 대신 로딩 표시, 누를 수 없음 */
  loading?: boolean;
  /** 제목 앞에 붙는 글자나 이모지 (예: '＋', '🛒') */
  icon?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * 버튼. 화면에서 Pressable로 버튼을 따로 만들지 말고 이걸 쓴다.
 * 예: <Button title="재료 추가하기" icon="＋" onPress={open} />
 */
export function Button({ title, onPress, variant = 'primary', size: s = 'md', disabled, loading, icon, style }: Props) {
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        s === 'sm' ? styles.sm : styles.md,
        styles[variant],
        disabled && (variant === 'primary' ? styles.primaryDisabled : styles.otherDisabled),
        pressed && !inactive && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.onPrimary : colors.primary} />
      ) : (
        <Text style={[styles.text, s === 'sm' && styles.textSm, textColor[variant]]} numberOfLines={1}>
          {icon ? `${icon} ${title}` : title}
        </Text>
      )}
    </Pressable>
  );
}

const textColor = StyleSheet.create({
  primary: { color: colors.onPrimary },
  outline: { color: colors.primary },
  ghost: { color: colors.text },
});

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  md: { height: size.button, borderRadius: 14, paddingHorizontal: spacing.lg },
  sm: { height: 34, borderRadius: 10, paddingHorizontal: 12 },
  primary: { backgroundColor: colors.primary },
  outline: { backgroundColor: colors.background, borderWidth: 1.5, borderColor: colors.primary },
  ghost: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  primaryDisabled: { backgroundColor: colors.primaryDisabled },
  otherDisabled: { opacity: 0.4 },
  pressed: { opacity: 0.75 },
  text: { fontSize: fontSize.button, fontWeight: '700' },
  textSm: { fontSize: fontSize.small },
});
