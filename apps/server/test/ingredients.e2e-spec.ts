import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { BASIC_INGREDIENTS } from './../src/recommendations/recommend.js';

// DB가 떠 있어야 한다: 로컬은 PostgreSQL, CI는 서비스 컨테이너. 테스트마다 새 게스트를 만들어 서로 섞이지 않게 한다.
describe('게스트와 재료 API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    // 정규화 확인용 마스터 재료 (여러 번 돌려도 하나만 남게 upsert)
    await prisma.ingredientMaster.upsert({
      where: { name: '계란' },
      update: {},
      create: { name: '계란', aliases: ['달걀'] },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const newGuest = async () => {
    const res = await request(app.getHttpServer())
      .post('/users/guest')
      .expect(201);
    return res.body.id as string;
  };
  const as = (userId: string) => ({ 'X-User-Id': userId });
  const egg = {
    name: '달걀',
    quantity: 6,
    unit: '개',
    storage: 'FRIDGE',
    expiryDate: '2026-12-05',
  };

  describe('게스트 (B3)', () => {
    it('게스트를 발급하면 UUID를 준다', async () => {
      expect(await newGuest()).toMatch(/^[0-9a-f-]{36}$/);
    });

    it('새 게스트 냉장고에는 기본 재료 11가지가 기한 없이 들어 있다 (#70)', async () => {
      const res = await request(app.getHttpServer())
        .get('/ingredients')
        .set(as(await newGuest()))
        .expect(200);
      expect(res.body.map((i: { name: string }) => i.name).sort()).toEqual(
        [...BASIC_INGREDIENTS].sort(),
      );
      expect(
        res.body.every((i: { expiryDate: null }) => i.expiryDate === null),
      ).toBe(true);
    });

    it('X-User-Id가 없으면 401과 message를 준다', async () => {
      const res = await request(app.getHttpServer())
        .get('/ingredients')
        .expect(401);
      expect(Object.keys(res.body)).toEqual(['message']);
    });

    it('UUID 형식이 아니면 401', () =>
      request(app.getHttpServer())
        .get('/ingredients')
        .set(as('demo-user'))
        .expect(401));

    it('없는 게스트 ID면 401', () =>
      request(app.getHttpServer())
        .get('/ingredients')
        .set(as('00000000-0000-4000-8000-000000000000'))
        .expect(401));
  });

  describe('재료 (B4)', () => {
    it('추가하면 별칭을 표준 이름으로 바꿔 저장하고 날짜는 YYYY-MM-DD로 준다', async () => {
      const user = await newGuest();
      const res = await request(app.getHttpServer())
        .post('/ingredients')
        .set(as(user))
        .send(egg)
        .expect(201);
      expect(res.body).toMatchObject({
        name: '계란',
        quantity: 6,
        unit: '개',
        storage: 'FRIDGE',
        expiryDate: '2026-12-05',
      });
      expect(typeof res.body.id).toBe('string');
      expect(typeof res.body.createdAt).toBe('string');
    });

    it('마스터에 없는 이름은 앞뒤 공백만 지우고 그대로 저장한다', async () => {
      const user = await newGuest();
      const res = await request(app.getHttpServer())
        .post('/ingredients')
        .set(as(user))
        .send({ ...egg, name: '  어머니표 된장 ', expiryDate: null })
        .expect(201);
      expect(res.body.name).toBe('어머니표 된장');
      expect(res.body.expiryDate).toBeNull();
    });

    it('목록은 내 재료만, 유통기한 빠른 순이고 유통기한 없는 것은 뒤에 온다', async () => {
      const me = await newGuest();
      const other = await newGuest();
      const post = (user: string, body: object) =>
        request(app.getHttpServer())
          .post('/ingredients')
          .set(as(user))
          .send(body)
          .expect(201);
      await post(me, { ...egg, name: '두부', expiryDate: null });
      await post(me, { ...egg, name: '대파', expiryDate: '2026-12-10' });
      await post(me, { ...egg, name: '우유', expiryDate: '2026-12-03' });
      await post(other, { ...egg, name: '남의 재료' });

      const res = await request(app.getHttpServer())
        .get('/ingredients')
        .set(as(me))
        .expect(200);
      expect(
        res.body
          .map((i: { name: string }) => i.name)
          .filter((n: string) => !BASIC_INGREDIENTS.has(n)),
      ).toEqual(['우유', '대파', '두부']);
    });

    it('수정은 보낸 칸만 바꾸고, 이름을 바꾸면 다시 정규화한다', async () => {
      const user = await newGuest();
      const created = await request(app.getHttpServer())
        .post('/ingredients')
        .set(as(user))
        .send({ ...egg, name: '우유' })
        .expect(201);
      const res = await request(app.getHttpServer())
        .patch(`/ingredients/${created.body.id}`)
        .set(as(user))
        .send({ name: '달걀', quantity: 2 })
        .expect(200);
      expect(res.body).toMatchObject({
        name: '계란',
        quantity: 2,
        unit: '개',
        expiryDate: '2026-12-05',
      });
    });

    it('삭제하면 204이고 목록에서 사라진다', async () => {
      const user = await newGuest();
      const created = await request(app.getHttpServer())
        .post('/ingredients')
        .set(as(user))
        .send(egg)
        .expect(201);
      await request(app.getHttpServer())
        .delete(`/ingredients/${created.body.id}`)
        .set(as(user))
        .expect(204);
      const list = await request(app.getHttpServer())
        .get('/ingredients')
        .set(as(user))
        .expect(200);
      expect(list.body.map((i: { id: string }) => i.id)).not.toContain(
        created.body.id,
      );
    });

    it('남의 재료는 수정·삭제할 수 없다 (404, 고쳐지지 않음)', async () => {
      const owner = await newGuest();
      const stranger = await newGuest();
      const created = await request(app.getHttpServer())
        .post('/ingredients')
        .set(as(owner))
        .send(egg)
        .expect(201);
      const url = `/ingredients/${created.body.id}`;
      await request(app.getHttpServer())
        .patch(url)
        .set(as(stranger))
        .send({ quantity: 1 })
        .expect(404);
      await request(app.getHttpServer())
        .delete(url)
        .set(as(stranger))
        .expect(404);
      const list = await request(app.getHttpServer())
        .get('/ingredients')
        .set(as(owner))
        .expect(200);
      expect(list.body[0].quantity).toBe(6);
    });

    it('수량만 고치면 유통기한은 그대로, expiryDate: null을 보내면 지운다', async () => {
      const user = await newGuest();
      const created = await request(app.getHttpServer())
        .post('/ingredients')
        .set(as(user))
        .send(egg)
        .expect(201);
      const url = `/ingredients/${created.body.id}`;
      const kept = await request(app.getHttpServer())
        .patch(url)
        .set(as(user))
        .send({ quantity: 3 })
        .expect(200);
      expect(kept.body.expiryDate).toBe('2026-12-05');
      const cleared = await request(app.getHttpServer())
        .patch(url)
        .set(as(user))
        .send({ expiryDate: null })
        .expect(200);
      expect(cleared.body.expiryDate).toBeNull();
    });

    it('재료 ID 형식이 틀리면 400 (500이 아님)', async () => {
      const user = await newGuest();
      await request(app.getHttpServer())
        .patch('/ingredients/abc')
        .set(as(user))
        .send({ quantity: 1 })
        .expect(400);
      await request(app.getHttpServer())
        .delete('/ingredients/abc')
        .set(as(user))
        .expect(400);
    });

    it('깨진 JSON은 400과 message (500이 아님)', async () => {
      const user = await newGuest();
      const res = await request(app.getHttpServer())
        .post('/ingredients')
        .set(as(user))
        .set('Content-Type', 'application/json')
        .send('{"name":')
        .expect(400);
      expect(Object.keys(res.body)).toEqual(['message']);
    });

    it.each([
      ['이름이 비어 있음', { ...egg, name: '   ' }],
      ['수량이 0', { ...egg, quantity: 0 }],
      ['수량이 음수', { ...egg, quantity: -1 }],
      ['수량이 너무 큼', { ...egg, quantity: 100001 }],
      ['보관 위치가 틀림', { ...egg, storage: 'GARAGE' }],
      ['없는 날짜', { ...egg, expiryDate: '2026-02-30' }],
      ['날짜 형식이 틀림', { ...egg, expiryDate: '12/05/2026' }],
    ])('잘못된 입력은 400과 message: %s', async (_label, body) => {
      const user = await newGuest();
      const res = await request(app.getHttpServer())
        .post('/ingredients')
        .set(as(user))
        .send(body)
        .expect(400);
      expect(typeof res.body.message).toBe('string');
    });
  });
});
