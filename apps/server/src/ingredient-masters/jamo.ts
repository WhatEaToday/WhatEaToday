// 한글 오타 비교용: 글자를 자모로 나눠(우유 → ㅇㅜㅇㅠ) 자모 몇 개가 다른지 센다

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = [
  '',
  'ㄱ',
  'ㄲ',
  'ㄳ',
  'ㄴ',
  'ㄵ',
  'ㄶ',
  'ㄷ',
  'ㄹ',
  'ㄺ',
  'ㄻ',
  'ㄼ',
  'ㄽ',
  'ㄾ',
  'ㄿ',
  'ㅀ',
  'ㅁ',
  'ㅂ',
  'ㅄ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ',
];
// 자판에서 두 번 눌러 만드는 겹모음·겹받침은 쪼갠다: 입력 중인 '고'+'ㅏ'와 '과'를 같게 보려고
const SPLIT: Record<string, string> = {
  ㅘ: 'ㅗㅏ',
  ㅙ: 'ㅗㅐ',
  ㅚ: 'ㅗㅣ',
  ㅝ: 'ㅜㅓ',
  ㅞ: 'ㅜㅔ',
  ㅟ: 'ㅜㅣ',
  ㅢ: 'ㅡㅣ',
  ㄳ: 'ㄱㅅ',
  ㄵ: 'ㄴㅈ',
  ㄶ: 'ㄴㅎ',
  ㄺ: 'ㄹㄱ',
  ㄻ: 'ㄹㅁ',
  ㄼ: 'ㄹㅂ',
  ㄽ: 'ㄹㅅ',
  ㄾ: 'ㄹㅌ',
  ㄿ: 'ㄹㅍ',
  ㅀ: 'ㄹㅎ',
  ㅄ: 'ㅂㅅ',
};

/** '우유' → 'ㅇㅜㅇㅠ', '닭' → 'ㄷㅏㄹㄱ'. 한글 아닌 글자는 소문자로 그대로, 공백은 뺀다 */
export function toJamo(text: string): string {
  let out = '';
  for (const ch of text.normalize('NFC').toLowerCase().replace(/\s+/g, '')) {
    const code = ch.charCodeAt(0) - 0xac00;
    const parts =
      code >= 0 && code < 11172
        ? [
            CHO[Math.floor(code / 588)],
            JUNG[Math.floor((code % 588) / 28)],
            JONG[code % 28],
          ]
        : [ch];
    for (const p of parts) out += SPLIT[p] ?? p;
  }
  return out;
}

/** 편집 거리 (넣기·빼기·바꾸기·옆 글자와 자리 바꾸기를 각각 1로). 'ㄷㄹㅏ' ↔ 'ㄷㅏㄹ' = 1 */
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) =>
      i === 0 ? j : j === 0 ? i : 0,
    ),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** 검색어 자모 길이별로 몇 개까지 틀려도 되나. 짧으면 엉뚱한 재료가 쏟아져서 0 */
export const allowedTypos = (queryJamo: string) =>
  queryJamo.length < 3 ? 0 : queryJamo.length < 8 ? 1 : 2;

/**
 * 검색어가 이름과 자모 몇 개 차이인지. 입력 중인 앞부분도 맞게 보려고
 * 이름 전체와, 이름 앞부분(검색어 길이만큼) 중 작은 쪽을 쓴다 ('양배ㅊ' → '양배추')
 */
export function typoDistance(queryJamo: string, name: string): number {
  const n = toJamo(name);
  return Math.min(
    editDistance(queryJamo, n),
    editDistance(queryJamo, n.slice(0, queryJamo.length)),
  );
}
