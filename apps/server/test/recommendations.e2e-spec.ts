import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

type Rec = { recipe: { title: string } };

// 다른 레시피와 섞이지 않게 이번 실행에만 쓰는 재료 이름으로 레시피를 만든다
describe('추천 API (e2e, B7)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const mine = `테스트재료-${tag}`;
  const other = `테스트없는재료-${tag}`;
  const recipeIds: number[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    const recipes: [string, string[]][] = [
      [`바로-${tag}`, [mine, mine, '물']],
      [`부족-${tag}`, [mine, other]],
      [`많이부족-${tag}`, [mine, other, `${other}2`, `${other}3`]],
    ];
    for (const [title, names] of recipes) {
      const r = await prisma.recipe.create({
        data: {
          sourceId: `e2e-${title}`,
          title,
          imageUrl: 'https://example.com/a.jpg',
          steps: ['끓인다'],
          ingredients: names.map((name) => ({ name, amount: '1개' })),
        },
      });
      recipeIds.push(r.id);
    }
  });

  afterAll(async () => {
    await prisma.recipe.deleteMany({ where: { id: { in: recipeIds } } });
    await app.close();
  });

  it('X-User-Id가 없으면 401', () =>
    request(app.getHttpServer()).get('/recommendations').expect(401));

  it('내 재료로 바로 되는 요리와 하나 부족한 요리를 나눠 준다', async () => {
    const server = app.getHttpServer();
    const guest = await request(server).post('/users/guest').expect(201);
    const as = { 'X-User-Id': guest.body.id as string };
    await request(server)
      .post('/ingredients')
      .set(as)
      .send({
        name: mine,
        quantity: 1,
        unit: '개',
        storage: 'FRIDGE',
        expiryDate: null,
      })
      .expect(201);

    const res = await request(server)
      .get('/recommendations')
      .set(as)
      .expect(200);
    const body = res.body as { readyNow: Rec[]; almost: Rec[] };
    const ready = body.readyNow.find((r) => r.recipe.title === `바로-${tag}`);
    const almost = body.almost.find((r) => r.recipe.title === `부족-${tag}`);
    // 같은 재료 두 줄은 한 번만, 소금(기본 재료)은 빼고 센다
    expect(ready).toMatchObject({
      recipe: { imageUrl: 'https://example.com/a.jpg' },
      have: [mine],
      missing: [],
      // 20 + 충족 40 + 쓰는 주재료 1개 3 (유통기한 없고 사전에 없는 재료라 급함 0)
      score: 63,
    });
    // 재료가 하나라도 들어가면 3개 부족해도 추천하고, 덜 부족한 요리가 먼저
    const mineAlmost = body.almost
      .filter((r) => r.recipe.title.endsWith(tag))
      .map((r) => r.recipe.title);
    expect(mineAlmost).toEqual([`부족-${tag}`, `많이부족-${tag}`]);
    expect(almost).toMatchObject({
      have: [mine],
      missing: [other],
      // 20 + 충족 1/2 × 40 + 3 − 부족 주재료 8
      score: 35,
    });
  });
});
