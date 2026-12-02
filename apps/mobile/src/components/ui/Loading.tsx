import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../../theme/tokens';
import { Button } from './Button';

/** 불러오는 중. 화면 가운데에 돌아가는 표시 */
export function Loading({ message }: { message?: string }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={message ?? '불러오는 중'}>
      <ActivityIndicator size="large" color={colors.primary} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

/**
 * 불러오기 실패. 다시 시도 버튼 포함.
 * 예: if (isError) return <ErrorState onRetry={refetch} />
 */
export function ErrorState({ message = '불러오지 못했어요', onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.icon}>⚠️</Text>
      <Text style={styles.title}>{message}</Text>
      <Text style={styles.message}>인터넷 연결을 확인하고 다시 시도해 주세요</Text>
      {onRetry ? <Button title="다시 시도" variant="outline" onPress={onRetry} style={styles.retry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.sm },
  icon: { fontSize: 40 },
  title: { fontSize: fontSize.section, fontWeight: '700', color: colors.text, textAlign: 'center' },
  message: { fontSize: fontSize.small, color: colors.textMuted, textAlign: 'center' },
  retry: { marginTop: spacing.md, alignSelf: 'stretch' },
});
