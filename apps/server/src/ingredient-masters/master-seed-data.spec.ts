import { readFileSync } from 'node:fs';
import { RECIPES_FILE } from '../../prisma/recipes-file.js';
import { normalizeName, type AliasMap } from './alias-map.js';
import { GENERIC_KINDS } from './generic.js';
import { MASTER_SEED } from './master-seed-data.js';

// 시드 목록 오타를 DB에 넣기 전에 잡는다 (DB unique 오류는 어느 줄이 틀렸는지 알려 주지 않는다)
describe('마스터 재료 시드 데이터', () => {
  const names = MASTER_SEED.map((m) => m.name);
  const allNames = MASTER_SEED.flatMap((m) => [
    m.name,
    ...m.aliases,
    ...(m.typos ?? []),
  ]);

  it('이름·별칭은 앞뒤 공백 없는 1~30자', () => {
    const bad = allNames.filter(
      (n) => n !== n.trim() || n.length === 0 || n.length > 30,
    );
    expect(bad).toEqual([]);
  });

  it('이름과 별칭이 통틀어 겹치지 않는다 (한 이름은 한 재료로만 바뀐다)', () => {
    const dup = allNames.filter((n, i) => allNames.indexOf(n) !== i);
    expect(dup).toEqual([]);
  });

  it('별칭에 자기 이름을 넣지 않는다 (표준 이름은 name 칸이 맡는다)', () => {
    const self = MASTER_SEED.filter((m) => m.aliases.includes(m.name));
    expect(self.map((m) => m.name)).toEqual([]);
    expect(new Set(names).size).toBe(names.length);
  });

  it('다른 재료를 별칭으로 묶지 않는다: 대파만 있는데 쪽파 레시피가 "다 있어요"가 되면 안 된다 (PR #27 리뷰)', () => {
    const masterOf = (n: string) =>
      MASTER_SEED.find((m) => m.name === n || m.aliases.includes(n))?.name;
    expect(masterOf('쪽파')).toBe('쪽파');
    expect(masterOf('실파')).toBe('쪽파');
    expect(masterOf('파')).toBe('대파');
    // 버섯도 종류마다 다른 재료 (2026-12-13): 팽이버섯만 있는데 표고버섯 레시피가 "있음"이 되면 안 된다
    expect(
      [
        '표고버섯',
        '새송이버섯',
        '느타리버섯',
        '팽이버섯',
        '양송이버섯',
        '버섯',
      ].map(masterOf),
    ).toEqual([
      '표고버섯',
      '새송이버섯',
      '느타리버섯',
      '팽이버섯',
      '양송이버섯',
      '버섯',
    ]);
    expect(masterOf('애느타리버섯')).toBe('느타리버섯');
  });

  it('보관 일수는 null이거나 1~365 정수', () => {
    const bad = MASTER_SEED.filter(
      (m) =>
        m.shelfDays !== null &&
        !(
          Number.isInteger(m.shelfDays) &&
          m.shelfDays >= 1 &&
          m.shelfDays <= 365
        ),
    );
    expect(bad.map((m) => m.name)).toEqual([]);
  });

  const aliasMap: AliasMap = new Map(
    MASTER_SEED.flatMap(({ name, category, aliases, typos = [] }) =>
      [name, ...aliases, ...typos].map((n) => [n, { name, category }] as const),
    ),
  );

  it('마른 미역·건미역은 미역으로 저장한다', () => {
    expect(
      ['마른 미역', '마른미역', '건미역', '자른미역'].map((n) =>
        normalizeName(aliasMap, n),
      ),
    ).toEqual(['미역', '미역', '미역', '미역']);
  });

  it('GENERIC_KINDS의 종류를 안 적은 이름과 모든 종류는 사전에 표준 이름으로 있다', () => {
    const set = new Set(names);
    const missing = [...GENERIC_KINDS].flatMap(([generic, kinds]) =>
      [generic, ...kinds].filter((n) => !set.has(n)),
    );
    expect(missing).toEqual([]);
  });

  it('recipes.json 재료 이름이 지금 사전의 표준 이름이다 (별칭을 늘리면 파일도 같이 고친다. db:seed가 파일 이름 그대로 넣는다)', () => {
    const recipes = JSON.parse(readFileSync(RECIPES_FILE, 'utf8')) as {
      title: string;
      ingredients: { name: string }[];
    }[];
    const stale = recipes.flatMap((r) =>
      r.ingredients
        .filter((i) => normalizeName(aliasMap, i.name) !== i.name)
        .map((i) => `${r.title}: ${i.name}`),
    );
    expect(stale).toEqual([]);
  });
});
