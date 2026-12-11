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
    await request(app.getHttpServer())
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

    const res = await request(app.getHttpServer())
      .get(`/recipes/${recipeId}`)
      .set(as)
      .expect(200);
    expect(res.body).toEqual({
      id: String(recipeId),
      title: '상세 테스트 된장국',
      imageUrl: null,
      steps: ['끓인다', '담는다'],
      ingredients: [
        { name: '대파', amount: '1대', have: true },
        { name: '두부', amount: '1/2모', have: false },
        { name: '대파', amount: '약간', have: true },
        // 기본 재료는 등록해야 있다 (#81), 물은 늘 있다고 본다
        { name: '소금', amount: '약간', have: false },
        { name: '물', amount: '2컵', have: true },
      ],
    });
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
