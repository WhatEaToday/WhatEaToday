/**
 * 디자인 토큰. 피그마의 Variables(색, 간격, 글자 크기)와 이름을 맞춘다.
 * 피그마에서 값이 바뀌면 여기만 고치면 앱 전체에 반영된다.
 * 화면 코드에서 '#22A06B' 같은 값을 직접 쓰지 말고 colors.primary처럼 가져다 쓴다.
 */
export const colors = {
  primary: '#22A06B',
  danger: '#E5484D',
  warning: '#F5A524',
  text: '#1C1C1E',
  textMuted: '#6B6B70',
  border: '#E4E4E7',
  background: '#FFFFFF',
  surface: '#F6F6F7',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const fontSize = {
  caption: 12,
  body: 15,
  title: 20,
  heading: 26,
} as const;
