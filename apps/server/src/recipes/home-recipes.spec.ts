import type { AliasMap } from '../ingredient-masters/alias-map.js';
import { MASTER_SEED } from '../ingredient-masters/master-seed-data.js';
import { BASIC_INGREDIENTS } from '../recommendations/recommend.js';
import { readFileSync } from 'node:fs';
import { RECIPES_FILE } from '../../prisma/recipes-file.js';
import { normalizeName } from '../ingredient-masters/alias-map.js';
import { homeRecipes } from './home-recipes.js';
import type { RecipeSnapshot } from './import-recipes.js';
import { parsePiece } from './parse-recipe.js';

// 실제 시드와 같은 사전으로 해석한다
const aliases: AliasMap = new Map(
  MASTER_SEED.flatMap(({ name, category, aliases: a, typos = [] }) =>
    [name, ...a, ...typos].map((n) => [n, { name, category }] as const),
  ),
);
const recipes = homeRecipes(aliases);

describe('homeRecipes (직접 쓴 집밥 레시피)', () => {
  it('모든 재료가 사전의 표준 이름이나 기본 재료로 해석된다 (추천에서 이름이 어긋나지 않게)', () => {
    const known = new Set([
      ...MASTER_SEED.map((m) => m.name),
      ...BASIC_INGREDIENTS,
    ]);
    const unknown = recipes.flatMap((r) =>
      r.ingredients.map((i) => i.name).filter((n) => !known.has(n)),
    );
    expect(unknown).toEqual([]);
  });

  it('"다진 마늘"은 기존 레시피처럼 마늘이 되고, 분량과 원문이 남는다', () => {
    const stew = recipes.find((r) => r.title === '된장찌개')!;
    expect(stew.ingredients).toContainEqual({
      name: '마늘',
      amount: '1작은술',
      raw: '다진 마늘 1작은술',
    });
  });

  it('sourceId는 home-로 시작하고 sourceId·제목이 겹치지 않으며, 조리 순서가 있다', () => {
    const ids = recipes.map((r) => r.sourceId);
    expect(ids.every((id) => id.startsWith('home-'))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(recipes.map((r) => r.title)).size).toBe(recipes.length);
    expect(recipes.every((r) => r.steps.length >= 3)).toBe(true);
  });

  it('다시 정규화(renormalize)가 원문 조각에서 같은 이름을 뽑는다', () => {
    const drift = recipes.flatMap((r) =>
      r.ingredients.filter(
        (i) => normalizeName(aliases, parsePiece(i.raw)?.name ?? '') !== i.name,
      ),
    );
    expect(drift).toEqual([]);
  });

  it('식품안전나라 레시피와 제목·sourceId가 겹치지 않는다 (추천에 같은 요리가 두 줄로 뜨지 않게)', () => {
    const file = JSON.parse(
      readFileSync(RECIPES_FILE, 'utf8'),
    ) as RecipeSnapshot[];
    const titles = new Set(file.map((r) => r.title.replace(/\s/g, '')));
    const ids = new Set(file.map((r) => r.sourceId));
    expect(
      recipes.filter(
        (r) => titles.has(r.title.replace(/\s/g, '')) || ids.has(r.sourceId),
      ),
    ).toEqual([]);
  });

  it('사진은 CC0 사진을 확인한 곳(위키미디어·Flickr·WordPress)의 https 주소이거나 없다 (사진 표에 오타로 없는 요리 이름이 있으면 안 된다)', () => {
    const withPhoto = recipes.filter((r) => r.imageUrl !== null);
    expect(
      withPhoto.every((r) =>
        /^https:\/\/((upload|thumb)\.wikimedia\.org|live\.staticflickr\.com|pd\.w\.org)\//.test(
          r.imageUrl!,
        ),
      ),
    ).toBe(true);
    expect(withPhoto.map((r) => r.title).sort()).toEqual(
      [
        '김치볶음밥',
        '계란찜',
        '된장찌개',
        '김치찌개',
        '콩나물국',
        '새우볶음밥',
        '어묵볶음',
        '김치전',
        '멸치주먹밥',
        '부추전',
        '계란볶음밥',
        '계란국',
        '두부부침',
      ].sort(),
    );
  });
});
