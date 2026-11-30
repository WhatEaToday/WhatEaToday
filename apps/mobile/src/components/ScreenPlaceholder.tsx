import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../theme/tokens';

type Props = {
  title: string;
  /** 이 화면에서 만들 것. 구현하면 이 컴포넌트를 지운다. */
  todo: string[];
  owner: string;
};

/** 아직 구현하지 않은 화면 자리 표시. 담당자와 할 일을 보여 준다. */
export function ScreenPlaceholder({ title, todo, owner }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.owner}>담당: {owner}</Text>
      {todo.map((item) => (
        <Text key={item} style={styles.item}>
          • {item}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  owner: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.md },
  item: { fontSize: fontSize.body, color: colors.text },
});
