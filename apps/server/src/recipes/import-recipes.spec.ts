import { readFileSync } from 'node:fs';
import { RECIPES_FILE } from '../../prisma/recipes-file.js';
import type { PrismaClient } from '../generated/prisma/client.js';
import {
  buildRecipe,
  selectRecipes,
  syncRecipes,
  type CookRow,
} from './import-recipes.js';

describe('syncRecipes', () => {
  it('100개 미만이면 DB를 건드리지 않고 멈춘다 (목록에 없는 레시피를 지우므로)', async () => {
    const prisma = new Proxy({} as PrismaClient, {
      get: () => {
        throw new Error('DB를 건드리면 안 된다');
      },
    });
    await expect(syncRecipes(prisma, [])).rejects.toThrow('100개');
  });
});

const aliases = new Map([
  ['계란', { name: '계란', category: '알·유제품' }],
  ['달걀', { name: '계란', category: '알·유제품' }],
  ['대파', { name: '대파', category: '채소' }],
  ['소금', { name: '소금', category: '양념' }],
  ['두부', { name: '두부', category: '콩·두부' }],
]);

let seq = 0;
const row = (over: Partial<CookRow> = {}): CookRow => ({
  RCP_SEQ: String(++seq),
  RCP_NM: '계란찜',
  RCP_PAT2: '반찬',
  RCP_PARTS_DTLS: '달걀 50g, 대파 5g, 소금 약간',
  ATT_FILE_NO_MAIN: 'http://www.foodsafetykorea.go.kr/a.png',
  MANUAL01: '1. 섞는다.a',
  ...over,
});

describe('buildRecipe', () => {
  it('원문 한 줄을 저장할 모양으로: 표준 이름, 원문 조각, https 사진', () => {
    const r = buildRecipe(row({ RCP_SEQ: '28' }), aliases);
    expect(r).toMatchObject({
      sourceId: '28',
      title: '계란찜',
      category: '반찬',
      imageUrl: 'https://www.foodsafetykorea.go.kr/a.png',
      steps: ['섞는다.'],
      failed: [],
    });
    expect(r.ingredients[0]).toEqual({
      name: '계란',
      amount: '50g',
      raw: '달걀 50g',
    });
  });

  it('마스터에 없는 이름은 그대로 둔다', () => {
    const r = buildRecipe(row({ RCP_PARTS_DTLS: '고수 5g' }), aliases);
    expect(r.ingredients[0].name).toBe('고수');
  });
});

it('레시피의 "다진마늘(10g)"은 마늘로 적는다 (통마늘·다진마늘 둘 다 맞게, 붙여 쓴 것도 띄어 쓴 것도)', () => {
  const aliasesWithMinced = new Map([
    ...aliases,
    ['다진마늘', { name: '다진마늘', category: '양념' }],
  ]);
  const r = buildRecipe(
    row({ RCP_PARTS_DTLS: '다진마늘(10g), 다진 마늘 5g, 두부 10g' }),
    aliasesWithMinced,
  );
  expect(r.ingredients.map((x) => x.name)).toEqual(['마늘', '마늘', '두부']);
});

describe('selectRecipes', () => {
  const build = (over: Partial<CookRow>) => buildRecipe(row(over), aliases);

  it('요리 종류마다 정한 개수까지만 고른다', () => {
    const recipes = [
      // 이름이 같으면 한 번만 고르므로 이름을 다르게
      ...Array.from({ length: 5 }, (_, i) =>
        build({ RCP_PAT2: '반찬', RCP_NM: `반찬${i}` }),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        build({ RCP_PAT2: '밥', RCP_NM: `밥${i}` }),
      ),
    ];
    const picked = selectRecipes(recipes, { 반찬: 2, 밥: 3 });
    expect(picked.filter((r) => r.category === '반찬')).toHaveLength(2);
    expect(picked.filter((r) => r.category === '밥')).toHaveLength(3);
  });

  it('사진·조리 순서가 없거나, 실패 조각이 있거나, 재료가 2개 미만이면 뺀다', () => {
    const recipes = [
      build({ ATT_FILE_NO_MAIN: '' }),
      build({ MANUAL01: '' }),
      build({ RCP_PARTS_DTLS: '달걀 50g, 12g' }),
      build({ RCP_PARTS_DTLS: '달걀 50g' }),
      build({ RCP_PARTS_DTLS: '3가지색 파프리카 10g, 대파 5g' }),
    ];
    expect(selectRecipes(recipes, { 반찬: 10 })).toEqual([]);
  });

  it('기본 양념을 뺀 주재료 중 마스터에 있는 비율이 높은 순', () => {
    const known = build({
      RCP_NM: '아는 재료',
      RCP_PARTS_DTLS: '달걀 50g, 두부 10g, 고수 1g, 소금 1g',
    });
    const unknown = build({
      RCP_NM: '모르는 재료',
      RCP_PARTS_DTLS: '고수 5g, 바질 3g, 소금 1g',
    });
    const picked = selectRecipes([unknown, known], { 반찬: 1 });
    expect(picked.map((r) => r.title)).toEqual(['아는 재료']);
  });

  it('같은 레시피 번호는 한 번만', () => {
    const a = build({ RCP_SEQ: '9' });
    expect(selectRecipes([a, { ...a }], { 반찬: 5 })).toHaveLength(1);
  });

  it('같은 이름(공백 무시)도 한 번만, 점수 높은 쪽을 남긴다 (식품안전나라 가지볶음 807·1034)', () => {
    const unknown = build({
      RCP_SEQ: '1',
      RCP_NM: '가지 볶음',
      RCP_PARTS_DTLS: '고수 5g, 바질 3g',
    });
    const known = build({
      RCP_SEQ: '2',
      RCP_NM: '가지볶음',
      RCP_PARTS_DTLS: '달걀 50g, 두부 10g',
    });
    expect(
      selectRecipes([unknown, known], { 반찬: 5 }).map((r) => r.sourceId),
    ).toEqual(['2']);
  });

  it('저장해 둔 recipes.json에 같은 이름의 레시피가 없다 (추천에 같은 요리가 두 줄로 뜨지 않게)', () => {
    const titles = (
      JSON.parse(readFileSync(RECIPES_FILE, 'utf8')) as { title: string }[]
    ).map((r) => r.title.replace(/\s/g, ''));
    expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
  });
});
