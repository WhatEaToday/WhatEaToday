import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fontSize, radius, size, spacing } from '../../theme/tokens';

type Props = Omit<TextInputProps, 'style'> & {
  /** 입력창 위 회색 제목 (재료 이름, 이메일 …) */
  label?: string;
  /** 있으면 빨간 테두리 + 아래 빨간 글씨 */
  error?: string;
  /** 오류가 없을 때 아래 회색 안내 (예: 8자 이상) */
  hint?: string;
  /** 입력창 오른쪽 끝에 넣을 것 (예: 비밀번호 '보기' 버튼) */
  right?: ReactNode;
  /** 입력창에 직접 접근할 때 (예: 다음 칸으로 포커스 옮기기) */
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

/**
 * 입력창. 누르면 초록 테두리, 오류면 빨간 테두리.
 * TextInput의 속성(value, onChangeText, secureTextEntry, keyboardType …)을 그대로 넘길 수 있다.
 * 예: <TextField label="이메일" value={email} onChangeText={setEmail} error={emailError} />
 */
export function TextField({ label, error, hint, right, onFocus, onBlur, ref, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.box, focused && styles.focused, !!error && styles.errorBox]}>
        <TextInput
          ref={ref}
          style={styles.input}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...input}
        />
        {right}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: fontSize.small, fontWeight: '700', color: colors.textMuted },
  box: {
    height: size.input,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  focused: { borderColor: colors.primary, borderWidth: 1.5 },
  errorBox: { borderColor: colors.danger, borderWidth: 1.5 },
  input: { flex: 1, height: '100%', fontSize: fontSize.button, color: colors.text },
  error: { fontSize: fontSize.caption, color: colors.danger },
  hint: { fontSize: fontSize.caption, color: colors.textMuted },
});
