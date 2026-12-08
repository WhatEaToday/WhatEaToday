import { BadRequestException } from '@nestjs/common';
import {
  findTypos,
  parseQuery,
  rankMasters,
} from './ingredient-masters.service.js';
import { MASTER_SEED } from './master-seed-data.js';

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

describe('findTypos (실제 시드 93개로)', () => {
  const rows = MASTER_SEED.map((s) => ({ ...s, typos: s.typos ?? [] }));
  const found = (q: string) => findTypos(rows, q).map((r) => r.name);

  it('요청 예시: 우ㅠ → 우유, ㄷ라걀 → 계란 (달걀은 계란의 별칭)', () => {
    expect(found('우ㅠ')[0]).toBe('우유');
    expect(found('ㄷ라걀')[0]).toBe('계란');
  });

  it('자모 비교로 못 잡는 영문 자판 오타는 typos 칸으로 (dndb → 우유)', () => {
    expect(found('dndb')).toEqual(['우유']);
    expect(found('DNDB')).toEqual(['우유']);
  });

  it('입력 중인 앞부분도 찾는다 (양배ㅊ → 양배추)', () => {
    expect(found('양배ㅊ')).toContain('양배추');
  });

  it('자모 3개 미만은 오타로 찾지 않는다 (엉뚱한 재료가 쏟아지지 않게)', () => {
    expect(found('ㄱ')).toEqual([]);
    expect(found('파')).toEqual([]);
  });

  it('많이 다른 말이나 기호는 아무것도 안 나온다', () => {
    expect(found('컴퓨터')).toEqual([]);
    expect(found('100%')).toEqual([]);
  });

  it('최대 5개', () => {
    expect(found('고기기').length).toBeLessThanOrEqual(5);
  });
});
