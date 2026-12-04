import { BadRequestException } from '@nestjs/common';
import { parseQuery, rankMasters } from './ingredient-masters.service.js';

const m = (name: string, aliases: string[] = []) => ({
  id: name,
  name,
  category: null,
  shelfDays: null,
  aliases,
});

describe('parseQuery', () => {
  it('앞뒤 공백을 지운다', () => expect(parseQuery('  파 ')).toBe('파'));
  it.each([undefined, '', '   '])('비었으면 null (%s)', (q) =>
    expect(parseQuery(q)).toBeNull(),
  );
  it.each([
    ['q가 두 번 옴', ['파', '마늘']],
    ['31자', '가'.repeat(31)],
  ])('%s → 400', (_l, q) =>
    expect(() => parseQuery(q)).toThrow(BadRequestException),
  );
});

describe('rankMasters', () => {
  it('정확히 같음 → 앞부분이 같음 → 나머지, 같은 등급은 이름순', () => {
    const rows = [m('양파'), m('파프리카'), m('대파', ['파']), m('파슬리')];
    expect(rankMasters(rows, '파').map((r) => r.name)).toEqual([
      '대파',
      '파슬리',
      '파프리카',
      '양파',
    ]);
  });

  it('별칭에 맞아도 표준 이름으로 나오고, 응답 별칭에서 자기 이름은 뺀다', () => {
    const [egg] = rankMasters([m('계란', ['계란', '달걀'])], '달걀');
    expect(egg).toEqual({
      id: '계란',
      name: '계란',
      category: null,
      shelfDays: null,
      aliases: ['달걀'],
    });
  });

  it('20개까지만', () => {
    const rows = Array.from({ length: 25 }, (_, i) => m(`파${i}`));
    expect(rankMasters(rows, '파')).toHaveLength(20);
  });

  it('영문은 대소문자를 가리지 않고 순위를 매긴다', () => {
    const rows = [m('BBQ소스'), m('bbq')];
    expect(rankMasters(rows, 'BBQ').map((r) => r.name)).toEqual([
      'bbq',
      'BBQ소스',
    ]);
  });
});
