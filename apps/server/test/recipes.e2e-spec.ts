import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { saveRecipes } from './../src/recipes/import-recipes.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

describe('레시피 상세 API (e2e, B8)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const sourceId = `e2e-detail-2147483647`;
  let recipeId: number;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    // "다진 마늘"이 다진마늘로 저장되는지 보는 테스트용. CI DB에는 재료 사전 시드가 없어서 직접 넣는다 (시드와 같은 값)
    await prisma.ingredientMaster.upsert({
      where: { name: '다진마늘' },
      update: {},
      create: {
        name: '다진마늘',
        category: '양념',
        shelfDays: 14,
        aliases: ['다진 마늘', '마늘다진것', '간마늘'],
      },
    });
    // 실제 수집과 같은 저장 함수로 넣어 position(원문 순서)까지 확인한다
    await saveRecipes(prisma, [
      {
        sourceId,
        title: '상세 테스트 된장국',
        imageUrl: null,
        steps: ['끓인다', '담는다'],
        ingredients: [
          { name: '대파', amount: '1대', raw: '대파 1대' },
          { name: '두부', amount: '1/2모', raw: '두부 1/2모' },
          { name: '대파', amount: '약간', raw: '대파 약간' },
          { name: '소금', amount: '약간', raw: '소금 약간' },
          { name: '물', amount: '2컵', raw: '물 2컵' },
        ],
      },
    ]);
    recipeId = (await prisma.recipe.findUniqueOrThrow({ where: { sourceId } }))
      .id;
  });

  afterAll(async () => {
    await prisma.recipe.deleteMany({ where: { sourceId } });
    await app.close();
  });

  const newGuest = async () => {
    const res = await request(app.getHttpServer())
      .post('/users/guest')
      .expect(201);
    return { 'X-User-Id': res.body.id as string };
  };

  it('X-User-Id가 없으면 401', () =>
    request(app.getHttpServer()).get(`/recipes/${recipeId}`).expect(401));

  it('원문 순서대로, 재료마다 내가 가졌는지(have)를 준다', async () => {
    const as = await newGuest();
    const leek = await request(app.getHttpServer())
      .post('/ingredients')
      .set(as)
      .send({
        name: '대파',
        quantity: 1,
        unit: '대',
        storage: 'FRIDGE',
        expiryDate: null,
      })
      .expect(201);

    const mine = { id: leek.body.id as string, name: '대파' };
    const res = await request(app.getHttpServer())
      .get(`/recipes/${recipeId}`)
      .set(as)
      .expect(200);
    expect(res.body).toEqual({
      id: String(recipeId),
      title: '상세 테스트 된장국',
      imageUrl: null,
      // 집밥이 아니어서 보여 줄 사진 출처 없음
      imageCredit: null,
      steps: ['끓인다', '담는다'],
      ingredients: [
        { name: '대파', amount: '1대', have: true, fromFridge: [mine] },
        { name: '두부', amount: '1/2모', have: false, fromFridge: [] },
        { name: '대파', amount: '약간', have: true, fromFridge: [mine] },
        // 기본 재료는 등록해야 있다 (#81), 물은 늘 있다고 보지만 냉장고 재료는 아니다
        { name: '소금', amount: '약간', have: false, fromFridge: [] },
        { name: '물', amount: '2컵', have: true, fromFridge: [] },
      ],
    });
  });

  it('냉장고의 다진마늘은 레시피 다진마늘 자리에만 온다 (마늘과 다른 재료, #84)', async () => {
    const as = await newGuest();
    const garlicId = `e2e-detail-garlic-${Date.now()}`;
    await saveRecipes(prisma, [
      {
        sourceId: garlicId,
        title: '상세 테스트 마늘볶음',
        imageUrl: null,
        steps: ['볶는다'],
        ingredients: [
          { name: '다진마늘', amount: '1쪽', raw: '다진 마늘 1쪽' },
          { name: '마늘', amount: '2쪽', raw: '마늘 2쪽' },
        ],
      },
    ]);
    try {
      const minced = await request(app.getHttpServer())
        .post('/ingredients')
        .set(as)
        .send({
          name: '다진 마늘',
          quantity: 1,
          unit: '개',
          storage: 'FRIDGE',
          expiryDate: null,
        })
        .expect(201);
      const { id } = await prisma.recipe.findUniqueOrThrow({
        where: { sourceId: garlicId },
      });
      const res = await request(app.getHttpServer())
        .get(`/recipes/${id}`)
        .set(as)
        .expect(200);
      expect(res.body.ingredients).toEqual([
        {
          name: '다진마늘',
          amount: '1쪽',
          have: true,
          fromFridge: [{ id: minced.body.id, name: '다진마늘' }],
        },
        { name: '마늘', amount: '2쪽', have: false, fromFridge: [] },
      ]);
    } finally {
      await prisma.recipe.deleteMany({ where: { sourceId: garlicId } });
    }
  });

  it('없는 레시피는 404와 message', async () => {
    const res = await request(app.getHttpServer())
      .get(`/recipes/2147483647`)
      .set(await newGuest())
      .expect(404);
    expect(res.body).toEqual({ message: '레시피를 찾을 수 없습니다' });
  });

  it('id가 순번 형식이 아니면 400', async () =>
    request(app.getHttpServer())
      .get('/recipes/abc')
      .set(await newGuest())
      .expect(400));
});
