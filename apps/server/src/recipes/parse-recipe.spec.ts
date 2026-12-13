import { parseParts, parseSteps, toHttps } from './parse-recipe.js';

// 예시는 모두 식품안전나라 COOKRCP01 실제 원문 (2026-12-04 조회)
const names = (text: string, title = '') =>
  parseParts(text, title).items.map((i) => i.name);

describe('parseParts: 재료 원문 나누기', () => {
  it('"이름 분량(보조 분량)" 모양', () => {
    expect(
      parseParts('연두부 75g(3/4모), 칵테일새우 20g(5마리)').items,
    ).toEqual([
      { name: '연두부', amount: '75g(3/4모)', raw: '연두부 75g(3/4모)' },
      {
        name: '칵테일새우',
        amount: '20g(5마리)',
        raw: '칵테일새우 20g(5마리)',
      },
    ]);
  });

  it('"이름(분량)" 모양', () => {
    expect(parseParts('표고버섯(3g), 방울토마토(2개)').items).toEqual([
      { name: '표고버섯', amount: '3g', raw: '표고버섯(3g)' },
      { name: '방울토마토', amount: '2개', raw: '방울토마토(2개)' },
    ]);
  });

  it('분량이 글자(약간·적당량)여도 나눈다', () => {
    expect(
      parseParts('참깨 약간, 소금 적당량').items.map((i) => i.amount),
    ).toEqual(['약간', '적당량']);
  });

  it('소제목 줄과 레시피 이름 줄은 버린다', () => {
    const text =
      '새우두부계란찜\n연두부 75g(3/4모), 달걀 30g(1/2개)\n고명\n시금치 10g(3줄기)';
    expect(names(text, '새우 두부 계란찜')).toEqual([
      '연두부',
      '달걀',
      '시금치',
    ]);
  });

  it('"•육수 :", "·양념장 :", "[1인분]" 같은 앞말을 지운다', () => {
    const text =
      '[1인분]조선부추 50g\n•육수 : 다시마(3g), 물(250g)\n·양념장 : 저염간장 3g(2/3작은술)';
    expect(names(text)).toEqual(['조선부추', '다시마', '물', '저염간장']);
  });

  it('콜론 없이 줄 앞에 붙은 소제목도 지운다', () => {
    const text =
      '재료 다진 돼지고기(50g), 가지(10g)\n고기 밑간 다진 파(5g), 소금(1g)';
    expect(names(text)).toEqual(['돼지고기', '가지', '파', '소금']);
  });

  it('손질법 앞말과 이름 안의 설명 괄호를 뗀다 (다진 마늘만 다진마늘로 남긴다)', () => {
    expect(
      names(
        '다진 마늘 2g(1/3작은술), 다진마늘 1g, 다진 돼지고기 50g, 황태(채) 15g(10개), 채 썬 양파 10g',
      ),
    ).toEqual(['다진마늘', '다진마늘', '돼지고기', '황태', '양파']);
  });

  it('빈 조각과 줄 끝 쉼표는 건너뛴다', () => {
    expect(
      names('설탕 3g, , 누룩소금 0.5g\n바게트(1/4개), 새송이버섯(15g),'),
    ).toEqual(['설탕', '누룩소금', '바게트', '새송이버섯']);
  });

  it('분량이 없는 재료도 살린다 (분량은 빈 글자)', () => {
    const r = parseParts('양파 10g, 고수, 배 5g\n고명\n김가루');
    expect(r.items.map((i) => [i.name, i.amount])).toEqual([
      ['양파', '10g'],
      ['고수', ''],
      ['배', '5g'],
      ['김가루', ''],
    ]);
    expect(r.failed).toEqual([]);
  });

  it('괄호 안의 쉼표로는 나누지 않는다', () => {
    expect(
      parseParts('두부 100g, 양념(간장 1큰술, 설탕 1작은술)').items.map(
        (i) => i.raw,
      ),
    ).toEqual(['두부 100g', '양념(간장 1큰술, 설탕 1작은술)']);
  });

  it('이름 앞의 숫자는 분량으로 보지 않는다', () => {
    expect(names('2배 식초 1큰술, 3분 카레 1봉')).toEqual([
      '2배 식초',
      '3분 카레',
    ]);
  });

  it('실제 원문의 흔들린 모양들 (1156건 돌려 보고 찾은 것)', () => {
    expect(
      names(
        '2인분 기준<br>[가정 간편식 재료] 고등어 1마리, [추가 재료] 쌈두부 50g\n후춧가루(0.5g, 파프리카(빨강) 15g\n돼지갈비(바비큐용) 120g [소스] 양파 20g',
      ),
    ).toEqual(['고등어', '쌈두부', '후춧가루', '파프리카', '돼지갈비', '양파']);
  });

  it('분량만 있는 조각은 실패로 모은다', () => {
    expect(parseParts('소금 1g, 12g').failed).toEqual(['12g']);
  });

  it('쉼표만 있는 줄에서 멈추지 않는다 (Neon 리뷰)', () => {
    expect(parseParts('양파 10g\n, ,\n: ,').items.map((i) => i.name)).toEqual([
      '양파',
    ]);
  });

  it('소제목 콜론만 지우고 뒤쪽 비율(1:1)은 남긴다 (Neon 리뷰)', () => {
    expect(names('양념장 : 간장 1큰술, 물 1컵(비율 1:1)')).toEqual([
      '간장',
      '물',
    ]);
    expect(names('•재료 : 고기 밑간 : 돼지고기 100g')).toEqual(['돼지고기']);
  });

  it('이름이 너무 길면(문장) 실패로 모은다', () => {
    const r = parseParts(
      '기호에 따라 다른 채소를 넣어도 맛있게 즐길 수 있어요',
    );
    expect(r.items).toEqual([]);
    expect(r.failed).toHaveLength(1);
  });
});

describe('parseSteps: 조리 순서', () => {
  it('앞 번호와 끝의 사진 표시 글자를 지우고 빈 칸은 뺀다', () => {
    expect(
      parseSteps({
        MANUAL01: '1. 손질된 새우를 끓는 물에 데쳐 건진다.a',
        MANUAL02: '2. 연두부를 믹서에 넣고 간다.b',
        MANUAL03: '',
      }),
    ).toEqual([
      '손질된 새우를 끓는 물에 데쳐 건진다.',
      '연두부를 믹서에 넣고 간다.',
    ]);
  });

  it('20단계까지 순서대로', () => {
    const row = Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [
        `MANUAL${String(i + 1).padStart(2, '0')}`,
        `${i + 1}. 단계${i + 1}`,
      ]),
    );
    expect(parseSteps(row)).toHaveLength(20);
    expect(parseSteps(row)[19]).toBe('단계20');
  });
});

describe('toHttps', () => {
  it('http 주소를 https로, 빈 값은 null', () => {
    expect(toHttps('http://www.foodsafetykorea.go.kr/a.png')).toBe(
      'https://www.foodsafetykorea.go.kr/a.png',
    );
    expect(toHttps('')).toBeNull();
    expect(toHttps(undefined)).toBeNull();
    expect(toHttps('  ')).toBeNull();
  });
});
