import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

type Item = { id: string; name: string; checked: boolean };

describe('장보기 API (e2e, B9)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const sourceId = `e2e-shopping-${randomUUID()}`;
  let recipeId: number;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    // 정규화 확인용 마스터 재료 (다른 e2e와 같은 값으로 upsert)
    await prisma.ingredientMaster.upsert({
      where: { name: '계란' },
      update: {},
      create: { name: '계란', aliases: ['달걀'] },
    });
    const recipe = await prisma.recipe.create({
      data: {
        sourceId,
        title: '장보기 테스트 찌개',
        steps: ['끓인다'],
        ingredients: ['계란', '대파', '두부', '대파', '소금', '물'].map(
          (name) => ({
            name,
            amount: '1개',
          }),
        ),
      },
    });
    recipeId = recipe.id;
  });

  afterAll(async () => {
    await prisma.recipe.deleteMany({ where: { sourceId } });
    await app.close();
  });

  const server = () => app.getHttpServer();
  const newGuest = async () => {
    const res = await request(server()).post('/users/guest').expect(201);
    return { 'X-User-Id': res.body.id as string };
  };
  const add = (as: Record<string, string>, name: string) =>
    request(server()).post('/shopping-items').set(as).send({ name });

  it('X-User-Id가 없으면 401', () =>
    request(server()).get('/shopping-items').expect(401));

  it('담을 때 표준 이름으로 바꾸고, 같은 재료는 한 줄만 남긴다', async () => {
    const as = await newGuest();
    const first = await add(as, '달걀').expect(201);
    expect(first.body).toMatchObject({
      name: '계란',
      checked: false,
      fromRecipeId: null,
    });
    // 산 것으로 체크한 뒤 다시 담으면 새 줄 대신 체크가 풀린다
    await request(server())
      .patch(`/shopping-items/${first.body.id}`)
      .set(as)
      .send({ checked: true })
      .expect(200);
    const again = await add(as, '계란').expect(201);
    expect(again.body).toMatchObject({ id: first.body.id, checked: false });

    const list = await request(server()).get('/shopping-items').set(as);
    expect((list.body as Item[]).map((i) => i.name)).toEqual(['계란']);
  });

  it('이름이 비었거나 checked가 boolean이 아니면 400', async () => {
    const as = await newGuest();
    await add(as, '  ').expect(400);
    const { body } = await add(as, '두부').expect(201);
    await request(server())
      .patch(`/shopping-items/${body.id}`)
      .set(as)
      .send({ checked: 'yes' })
      .expect(400);
  });

  it('남의 항목은 체크·삭제할 수 없다 (404)', async () => {
    const owner = await newGuest();
    const other = await newGuest();
    const { body } = await add(owner, '대파').expect(201);
    await request(server())
      .patch(`/shopping-items/${body.id}`)
      .set(other)
      .send({ checked: true })
      .expect(404);
    await request(server())
      .delete(`/shopping-items/${body.id}`)
      .set(other)
      .expect(404);
    await request(server())
      .delete(`/shopping-items/${body.id}`)
      .set(owner)
      .expect(204);
  });

  it('레시피의 부족한 재료를 한 번만 담는다: 냉장고·목록에 있는 것, 등록한 기본 재료, 물은 뺀다', async () => {
    const as = await newGuest();
    await request(server())
      .post('/ingredients')
      .set(as)
      .send({
        name: '계란',
        quantity: 2,
        unit: '개',
        storage: 'FRIDGE',
        expiryDate: null,
      })
      .expect(201);
    await request(server())
      .post('/ingredients')
      .set(as)
      .send({
        name: '소금',
        quantity: 1,
        unit: '개',
        storage: 'ROOM',
        expiryDate: null,
      })
      .expect(201);
    await add(as, '두부').expect(201);

    const res = await request(server())
      .post(`/shopping-items/from-recipe/${recipeId}`)
      .set(as)
      .expect(201);
    expect(res.body).toEqual([
      expect.objectContaining({
        name: '대파',
        checked: false,
        fromRecipeId: String(recipeId),
      }),
    ]);

    // 다시 눌러도 더 담기지 않는다
    const again = await request(server())
      .post(`/shopping-items/from-recipe/${recipeId}`)
      .set(as)
      .expect(201);
    expect(again.body).toEqual([]);
  });

  it('등록하지 않은 기본 재료는 부족한 재료로 담고, 물은 담지 않는다 (#81)', async () => {
    const as = await newGuest();
    const detail = await request(server())
      .get(`/recipes/${recipeId}`)
      .set(as)
      .expect(200);
    const have = (name: string) =>
      detail.body.ingredients.find((i: { name: string }) => i.name === name)
        .have;
    expect(have('소금')).toBe(false);
    expect(have('물')).toBe(true);
    const res = await request(server())
      .post(`/shopping-items/from-recipe/${recipeId}`)
      .set(as)
      .expect(201);
    expect(res.body.map((i: { name: string }) => i.name)).toEqual([
      '계란',
      '대파',
      '두부',
      '소금',
    ]);
  });

  it('산 것으로 체크된 재료는 다시 담으면 체크가 풀리고 응답에 원문 순서로 들어간다 (#43 리뷰)', async () => {
    const as = await newGuest();
    const first = await request(server())
      .post(`/shopping-items/from-recipe/${recipeId}`)
      .set(as)
      .expect(201);
    expect((first.body as Item[]).map((i) => i.name)).toEqual([
      '계란',
      '대파',
      '두부',
      '소금',
    ]);
    const leek = (first.body as Item[]).find((i) => i.name === '대파')!;
    await request(server())
      .patch(`/shopping-items/${leek.id}`)
      .set(as)
      .send({ checked: true })
      .expect(200);

    const again = await request(server())
      .post(`/shopping-items/from-recipe/${recipeId}`)
      .set(as)
      .expect(201);
    expect(again.body).toEqual([
      expect.objectContaining({ id: leek.id, name: '대파', checked: false }),
    ]);
  });

  it('없는 레시피는 404', async () =>
    request(server())
      .post(`/shopping-items/from-recipe/2147483647`)
      .set(await newGuest())
      .expect(404));

  it('레시피가 지워져도 장보기 줄은 남고 연결만 끊긴다', async () => {
    const as = await newGuest();
    const temp = await prisma.recipe.create({
      data: {
        sourceId: `e2e-shopping-temp-${randomUUID()}`,
        title: '지울 레시피',
        steps: [],
        ingredients: [{ name: '애호박', amount: '1개' }],
      },
    });
    await request(server())
      .post(`/shopping-items/from-recipe/${temp.id}`)
      .set(as)
      .expect(201);
    await prisma.recipe.delete({ where: { id: temp.id } });

    const list = await request(server()).get('/shopping-items').set(as);
    expect(list.body).toEqual([
      expect.objectContaining({ name: '애호박', fromRecipeId: null }),
    ]);
  });

  describe('살 개수 quantity (#109)', () => {
    const patch = (as: Record<string, string>, id: string, body: object) =>
      request(server()).patch(`/shopping-items/${id}`).set(as).send(body);

    it('담으면 1개, 개수만 보내 바꾸면 다시 열어도 그대로, 체크만 보내도 개수는 그대로', async () => {
      const as = await newGuest();
      const { body } = await add(as, '우유').expect(201);
      expect(body.quantity).toBe(1);
      await patch(as, body.id, { quantity: 4 }).expect(200);
      await patch(as, body.id, { checked: true }).expect(200);
      const list = await request(server()).get('/shopping-items').set(as);
      expect(list.body).toEqual([
        expect.objectContaining({ name: '우유', quantity: 4, checked: true }),
      ]);
      // 둘 다 보내도 된다
      const both = await patch(as, body.id, {
        checked: false,
        quantity: 2,
      }).expect(200);
      expect(both.body).toMatchObject({ checked: false, quantity: 2 });
    });

    it('개수는 1~99 정수만, 아무것도 안 보내면 400, 남의 항목은 404', async () => {
      const as = await newGuest();
      const { body } = await add(as, '양파').expect(201);
      for (const quantity of [0, 100, 1.5, '3', null])
        await patch(as, body.id, { quantity }).expect(400);
      await patch(as, body.id, {}).expect(400);
      await patch(await newGuest(), body.id, { quantity: 3 }).expect(404);
    });

    it('안 산 줄을 다시 담으면 고른 개수를 두고, 산 것으로 체크된 줄을 다시 담으면 살 것 + 1개로', async () => {
      const as = await newGuest();
      const { body } = await add(as, '두부').expect(201);
      await patch(as, body.id, { quantity: 3 }).expect(200);
      expect((await add(as, '두부').expect(201)).body.quantity).toBe(3);
      await patch(as, body.id, { checked: true }).expect(200);
      expect((await add(as, '두부').expect(201)).body).toMatchObject({
        checked: false,
        quantity: 1,
      });
    });

    it('레시피에서 다시 담아 체크가 풀린 재료도 1개로', async () => {
      const as = await newGuest();
      const first = await request(server())
        .post(`/shopping-items/from-recipe/${recipeId}`)
        .set(as)
        .expect(201);
      const leek = (first.body as (Item & { quantity: number })[]).find(
        (i) => i.name === '대파',
      )!;
      expect(leek.quantity).toBe(1);
      await patch(as, leek.id, { quantity: 5, checked: true }).expect(200);
      const again = await request(server())
        .post(`/shopping-items/from-recipe/${recipeId}`)
        .set(as)
        .expect(201);
      expect(again.body).toEqual([
        expect.objectContaining({ id: leek.id, checked: false, quantity: 1 }),
      ]);
    });
  });
});
