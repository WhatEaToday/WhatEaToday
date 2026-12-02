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
  /** 버튼·배지 위 글자 (흰색) */
  onPrimary: '#FFFFFF',
  /** 배지·선택 상태의 연한 바탕 */
  primarySoft: '#E8F6EF',
  dangerSoft: '#FDECEC',
  warningSoft: '#FEF4E2',
  /** 연한 주황 바탕 위 글자 (warning은 흰 바탕에서 잘 안 보여서 더 진하게) */
  warningText: '#B7791F',
  /** 비활성 버튼 바탕 */
  primaryDisabled: '#BFE5D3',
} as const;

/** 모서리 둥글기 */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/** 누르는 요소 높이 */
export const size = {
  button: 52,
  input: 48,
  /** 손가락으로 누를 수 있는 최소 크기 */
  touch: 44,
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
  small: 13,
  body: 15,
  button: 16,
  section: 18,
  title: 20,
  heading: 26,
} as const;
