import type { AliasMap } from '../ingredient-masters/alias-map.js';
import { MASTER_SEED } from '../ingredient-masters/master-seed-data.js';
import { BASIC_INGREDIENTS } from '../recommendations/recommend.js';
import { readFileSync } from 'node:fs';
import { RECIPES_FILE } from '../../prisma/recipes-file.js';
import { normalizeName } from '../ingredient-masters/alias-map.js';
import { homeRecipes, imageCreditFor } from './home-recipes.js';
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

  it('"다진 마늘"은 다진마늘이 되고(마늘과 다른 재료), 분량과 원문이 남는다', () => {
    const stew = recipes.find((r) => r.title === '된장찌개')!;
    expect(stew.ingredients).toContainEqual({
      name: '다진마늘',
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

  it('집밥 19개 모두 사진이 있고, 사진을 확인한 곳(위키미디어·Flickr·WordPress)의 https 주소다', () => {
    expect(recipes.filter((r) => !r.imageUrl).map((r) => r.title)).toEqual([]);
    expect(
      recipes.every((r) =>
        /^https:\/\/((upload|thumb)\.wikimedia\.org|live\.staticflickr\.com|pd\.w\.org)\//.test(
          r.imageUrl!,
        ),
      ),
    ).toBe(true);
  });

  it('CC BY 사진만 화면에 보여 줄 출처(imageCredit)가 있다', () => {
    const id = (t: string) => recipes.find((r) => r.title === t)!.sourceId;
    expect(imageCreditFor(id('계란말이'))).toEqual({
      text: expect.stringMatching(
        /^사진: .+ \/ CC BY 2\.0 \(Wikimedia Commons\)$/,
      ),
      url: expect.stringMatching(
        /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/,
      ),
    });
    expect(imageCreditFor(id('김치볶음밥'))).toBeNull(); // CC0
    expect(imageCreditFor('1034')).toBeNull(); // 식품안전나라 레시피
    const withCredit = recipes
      .filter((r) => imageCreditFor(r.sourceId))
      .map((r) => r.title)
      .sort();
    expect(withCredit).toEqual(
      [
        '감자볶음',
        '감자조림',
        '계란말이',
        '두부부침',
        '두부조림',
        '멸치볶음',
        '무생채',
      ].sort(),
    );
  });
});
