import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { loadAliasMap } from './../src/ingredient-masters/alias-map.js';
import { seedMasters } from './../src/ingredient-masters/seed-masters.js';
import {
  buildRecipe,
  renormalize,
  saveRecipes,
  type CookRow,
} from './../src/recipes/import-recipes.js';
import { toParts } from './../src/recipes/recipe-parts.js';

// 실제 수집 레시피와 섞이지 않게 테스트 레시피 번호는 'test-'로 시작한다
describe('레시피 저장과 다시 정규화 (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const row: CookRow = {
    RCP_SEQ: 'test-1',
    RCP_NM: '테스트 계란국',
    RCP_PAT2: '국&찌개',
    RCP_PARTS_DTLS: '달걀 50g, 다진 대파 5g, 물 300ml',
    ATT_FILE_NO_MAIN: 'http://www.foodsafetykorea.go.kr/a.png',
    MANUAL01: '1. 끓인다.a',
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    await seedMasters(prisma);
    await prisma.recipe.deleteMany({
      where: { sourceId: { startsWith: 'test-' } },
    });
  });

  afterAll(async () => {
    await prisma.recipe.deleteMany({
      where: { sourceId: { startsWith: 'test-' } },
    });
    await app.close();
  });

  const saved = async () => {
    const r = await prisma.recipe.findUniqueOrThrow({
      where: { sourceId: 'test-1' },
    });
    return { ...r, ingredients: toParts(r.ingredients) };
  };
  const eggName = async () =>
    (await saved()).ingredients.find((i) => i.raw === '달걀 50g')?.name;

  it('저장하면 표준 이름과 원문이 원문 순서로 남고, 두 번 저장해도 재료가 늘지 않는다', async () => {
    const recipe = buildRecipe(row, await loadAliasMap(prisma));
    await saveRecipes(prisma, [recipe]);
    await saveRecipes(prisma, [recipe]);
    const r = await saved();
    expect(r.imageUrl).toBe('https://www.foodsafetykorea.go.kr/a.png');
    expect(r.steps).toEqual(['끓인다.']);
    expect(r.ingredients.map((i) => `${i.name}|${i.raw}`)).toEqual([
      '계란|달걀 50g',
      '대파|다진 대파 5g',
      '물|물 300ml',
    ]);
  });

  it('다시 정규화: 원문에서 이름을 다시 뽑아 표준 이름으로 고친다', async () => {
    const r = await saved();
    await prisma.recipe.update({
      where: { id: r.id },
      data: {
        ingredients: r.ingredients.map((i) =>
          i.raw === '달걀 50g' ? { ...i, name: '달걀' } : i,
        ),
      },
    });

    const dry = await renormalize(prisma, { apply: false });
    expect(dry.recipe).toContainEqual({ from: '달걀', to: '계란' });
    expect(await eggName()).toBe('달걀');

    await renormalize(prisma, { apply: true });
    expect(await eggName()).toBe('계란');
    // 다른 재료와 순서는 그대로
    expect((await saved()).ingredients.map((i) => i.name)).toEqual([
      '계란',
      '대파',
      '물',
    ]);
  });

  it('다시 정규화: 사용자 재료는 --apply일 때만 표준 이름으로 바꾼다', async () => {
    const user = await prisma.user.create({ data: { nickname: '테스트' } });
    const item = await prisma.ingredient.create({
      data: {
        userId: user.id,
        name: '달걀',
        quantity: 1,
        unit: '개',
        storage: 'FRIDGE',
      },
    });
    expect((await renormalize(prisma, { apply: false })).user).toContainEqual({
      from: '달걀',
      to: '계란',
    });
    await renormalize(prisma, { apply: true });
    expect(
      (await prisma.ingredient.findUniqueOrThrow({ where: { id: item.id } }))
        .name,
    ).toBe('계란');
    await prisma.user.delete({ where: { id: user.id } });
  });

  it('다시 정규화: 장보기 이름도 맞추고, 표준 이름 줄이 이미 있으면 별칭 줄은 지운다', async () => {
    const a = await prisma.user.create({ data: { nickname: '테스트' } });
    const b = await prisma.user.create({ data: { nickname: '테스트' } });
    // 저장할 때 정규화를 거치지 않은 옛 줄을 직접 넣는다 (별칭을 나중에 늘린 경우)
    const onlyAlias = await prisma.shoppingItem.create({
      data: { userId: a.id, name: '달걀' },
    });
    // b: 계란은 이미 사서 체크했고, 달걀(별칭)은 레시피에서 담은 아직 안 산 줄 → 합치면 살 것 + 레시피 연결이 남아야 한다
    const recipe = await prisma.recipe.create({
      data: {
        sourceId: `e2e-renorm-${Date.now()}`,
        title: '정규화 테스트',
        steps: [],
        ingredients: [],
      },
    });
    const dup = await prisma.shoppingItem.create({
      data: { userId: b.id, name: '달걀', fromRecipeId: recipe.id },
    });
    const std = await prisma.shoppingItem.create({
      data: { userId: b.id, name: '계란', checked: true },
    });
    try {
      expect(
        (await renormalize(prisma, { apply: false })).shopping,
      ).toContainEqual({ from: '달걀', to: '계란' });
      await renormalize(prisma, { apply: true });
      expect(
        (
          await prisma.shoppingItem.findUniqueOrThrow({
            where: { id: onlyAlias.id },
          })
        ).name,
      ).toBe('계란');
      expect(
        await prisma.shoppingItem.findUnique({ where: { id: dup.id } }),
      ).toBeNull();
      expect(
        await prisma.shoppingItem.findUniqueOrThrow({ where: { id: std.id } }),
      ).toMatchObject({
        name: '계란',
        checked: false,
        fromRecipeId: recipe.id,
      });
    } finally {
      await prisma.user.deleteMany({ where: { id: { in: [a.id, b.id] } } });
      await prisma.recipe.delete({ where: { id: recipe.id } });
    }
  });
});
