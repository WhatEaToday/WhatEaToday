import { allowedTypos, editDistance, toJamo, typoDistance } from './jamo.js';

describe('toJamo', () => {
  it.each([
    ['우유', 'ㅇㅜㅇㅠ'],
    ['우ㅠ', 'ㅇㅜㅠ'],
    ['달걀', 'ㄷㅏㄹㄱㅑㄹ'],
    ['ㄷ라걀', 'ㄷㄹㅏㄱㅑㄹ'],
    // 겹받침·겹모음은 자판처럼 쪼갠다
    ['닭', 'ㄷㅏㄹㄱ'],
    ['돼지', 'ㄷㅗㅐㅈㅣ'],
    ['고ㅏ', 'ㄱㅗㅏ'],
    // 한글 아닌 글자는 소문자로, 공백은 뺀다
    [' Dndb ', 'dndb'],
    // 자모가 쪼개진 채 들어와도(NFD, 맥·iOS) 같게 본다
    ['우유'.normalize('NFD'), 'ㅇㅜㅇㅠ'],
    ['', ''],
  ])('%j → %j', (text, jamo) => expect(toJamo(text)).toBe(jamo));
});

describe('editDistance', () => {
  it.each([
    ['', '', 0],
    ['abc', 'abc', 0],
    ['ㅇㅜㅠ', 'ㅇㅜㅇㅠ', 1], // 빠뜨림
    ['ㄷㄹㅏ', 'ㄷㅏㄹ', 1], // 옆 글자와 자리 바뀜
    ['ㄷㅐㅍㅏ', 'ㄷㅐㅍㅐ', 1], // 바꿈
    ['', 'ㅇㅜ', 2],
  ])('%j ↔ %j = %d', (a, b, d) => expect(editDistance(a, b)).toBe(d));
});

describe('typoDistance', () => {
  it('요청 예시: 우ㅠ → 우유, ㄷ라걀 → 달걀 은 1개 차이', () => {
    expect(typoDistance(toJamo('우ㅠ'), '우유')).toBe(1);
    expect(typoDistance(toJamo('ㄷ라걀'), '달걀')).toBe(1);
  });

  it('입력 중인 앞부분도 맞춘다 (양배ㅊ → 양배추)', () => {
    expect(typoDistance(toJamo('양배ㅊ'), '양배추')).toBe(0);
  });

  it('많이 다르면 멀다', () => {
    expect(typoDistance(toJamo('우유'), '간장')).toBeGreaterThan(1);
  });
});

describe('allowedTypos', () => {
  it('자모 3개 미만은 오타를 보지 않고, 길수록 더 봐준다', () => {
    expect(allowedTypos(toJamo('파'))).toBe(0);
    expect(allowedTypos(toJamo('우ㅠ'))).toBe(1);
    expect(allowedTypos(toJamo('돼지고기'))).toBe(2);
  });
});
