import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, EmptyState, ErrorState, ExpiryBadge, Loading, TextField } from '../../components/ui';
import { todayString } from '../../lib/expiry';
import { colors, fontSize, spacing } from '../../theme/tokens';

/**
 * 공통 컴포넌트 모아 보기 (개발용). 앱 화면에는 링크가 없고 주소로만 연다.
 * Expo Go: 개발자 메뉴 대신 웹에서 http://localhost:8081/dev/components
 */
export default function ComponentsPreview() {
  const [name, setName] = useState('');
  const day = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return todayString(d);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Section title="Button">
        <Button title="재료 추가하기" icon="＋" />
        <Button title="부족한 재료 1개 장보기에 담기" icon="🛒" variant="outline" />
        <Button title="가입하고 시작하기" disabled />
        <Button title="저장" loading />
        <View style={styles.row}>
          <Button title="로그인" variant="ghost" size="sm" />
          <Button title="회원가입" size="sm" />
        </View>
      </Section>

      <Section title="Badge / ExpiryBadge">
        <View style={styles.row}>
          <ExpiryBadge expiryDate={day(-2)} />
          <ExpiryBadge expiryDate={day(0)} />
          <ExpiryBadge expiryDate={day(1)} />
          <ExpiryBadge expiryDate={day(3)} />
          <ExpiryBadge expiryDate={day(12)} />
          <ExpiryBadge expiryDate={null} />
        </View>
        <View style={styles.row}>
          <Badge tone="danger">🔥 대파 곧 상해요</Badge>
          <Badge tone="success">✓ 가진 재료 5/5</Badge>
        </View>
      </Section>

      <Section title="Card">
        <View style={styles.row}>
          <Card style={styles.ingredientCard}>
            <Text style={styles.emoji}>🥬</Text>
            <Text style={styles.name}>대파</Text>
            <Text style={styles.meta}>1/2단 · 냉장</Text>
            <ExpiryBadge expiryDate={day(1)} />
          </Card>
          <Card style={styles.ingredientCard} onPress={() => {}} accessibilityLabel="두부">
            <Text style={styles.emoji}>🧈</Text>
            <Text style={styles.name}>두부</Text>
            <Text style={styles.meta}>1모 · 냉장</Text>
            <ExpiryBadge expiryDate={day(2)} />
          </Card>
        </View>
      </Section>

      <Section title="TextField">
        <TextField label="재료 이름" placeholder="예: 계란" value={name} onChangeText={setName} />
        <TextField label="이메일" value="jeonghyun@example.com" error="이미 가입된 이메일이에요" />
        <TextField label="비밀번호" value="password" secureTextEntry hint="8자 이상" right={<Text style={styles.meta}>보기</Text>} />
      </Section>

      <Section title="EmptyState">
        <EmptyState
          icon="🧊"
          title="냉장고가 비어 있어요"
          description={'가진 재료를 넣으면\n지금 만들 수 있는 요리를 추천해 드려요'}
          action={<Button title="재료 추가하기" icon="＋" />}
        />
      </Section>

      <Section title="Loading / ErrorState">
        <View style={styles.box}>
          <Loading message="불러오는 중" />
        </View>
        <View style={styles.box}>
          <ErrorState onRetry={() => {}} />
        </View>
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.lg, paddingBottom: spacing.xl },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: fontSize.section, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  ingredientCard: { width: 108, gap: 2 },
  emoji: { fontSize: 26 },
  name: { fontSize: fontSize.body, fontWeight: '600', color: colors.text, marginTop: 6 },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: 6 },
  box: { height: 260, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
});
