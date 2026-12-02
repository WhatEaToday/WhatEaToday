import type { Recommendation } from '@whateatoday/shared';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { useRecommendations } from '../../api/hooks';
import { colors, fontSize, spacing } from '../../theme/tokens';

// ponytail: 공통 컴포넌트(A2: Card, Badge, EmptyState, Loading)가 머지되면 아래 기본 컴포넌트를 바꾼다.

export default function RecommendScreen() {
  const { data, isPending, isError, error, refetch, isRefetching } = useRecommendations();

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>추천을 불러오지 못했어요</Text>
        <Text style={styles.caption}>{error.message}</Text>
        <Pressable onPress={() => refetch()} style={styles.retry} accessibilityRole="button">
          <Text style={styles.retryText}>다시 시도</Text>
        </Pressable>
      </View>
    );
  }

  const sections = [
    { title: '지금 만들 수 있어요', data: data.readyNow },
    { title: '1~2개만 더 있으면 돼요', data: data.almost },
  ].filter((s) => s.data.length > 0);

  return (
    <SectionList
      style={styles.list}
      contentContainerStyle={styles.content}
      sections={sections}
      keyExtractor={(item) => item.recipe.id}
      renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
      renderItem={({ item }) => <RecommendCard item={item} />}
      stickySectionHeadersEnabled={false}
      refreshing={isRefetching}
      onRefresh={refetch}
      ListEmptyComponent={
        <View style={styles.center}>
          <Text style={styles.muted}>만들 수 있는 요리가 아직 없어요</Text>
          <Text style={styles.caption}>내 냉장고에 재료를 더 추가해 보세요</Text>
        </View>
      }
    />
  );
}

function RecommendCard({ item }: { item: Recommendation }) {
  return (
    <Pressable
      onPress={() => router.push(`/recipe/${item.recipe.id}`)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${item.recipe.title} 레시피 보기`}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{item.recipe.title}</Text>
        {item.usesExpiringSoon && <Text style={styles.badge}>유통기한 임박 재료</Text>}
      </View>
      <Text style={styles.caption}>
        <Text style={styles.have}>있음 </Text>
        {item.have.join(', ') || '없음'}
      </Text>
      {item.missing.length > 0 && (
        <Text style={styles.caption}>
          <Text style={styles.missing}>부족 </Text>
          {item.missing.join(', ')}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm, flexGrow: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  sectionTitle: {
    fontSize: fontSize.title,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.xs,
  },
  pressed: { opacity: 0.6 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  cardTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, flexShrink: 1 },
  badge: {
    fontSize: fontSize.caption,
    color: colors.background,
    backgroundColor: colors.warning,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  have: { color: colors.primary, fontWeight: '700' },
  missing: { color: colors.danger, fontWeight: '700' },
  muted: { fontSize: fontSize.body, color: colors.text },
  caption: { fontSize: fontSize.caption, color: colors.textMuted },
  retry: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  retryText: { color: colors.background, fontWeight: '700' },
});
