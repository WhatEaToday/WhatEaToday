/** 이메일 모양 검사. 화면에서는 "@와 ." 정도만 보고, 자세한 검사는 서버가 한다 */
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
