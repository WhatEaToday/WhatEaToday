import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { seedMasters } from './../src/ingredient-masters/seed-masters.js';

describe('마스터 재료 시드와 자동완성 (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    await seedMasters(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  const search = (q: string) =>
    request(app.getHttpServer()).get('/ingredient-masters').query({ q });

  it('시드를 두 번 돌려도 같은 결과 (멱등)', async () => {
    const before = await prisma.ingredientAlias.count();
    await seedMasters(prisma);
    expect(await prisma.ingredientAlias.count()).toBe(before);
  });

  it('시드는 표준 이름 자신도 별칭 표에 넣는다 (다른 재료 별칭과 겹침을 DB가 막게)', async () => {
    const self = await prisma.ingredientAlias.findUnique({
      where: { alias: '대파' },
      select: { master: { select: { name: true } } },
    });
    expect(self?.master.name).toBe('대파');
  });

  it('시드에서 뺀 별칭은 다시 돌리면 지워진다', async () => {
    const master = await prisma.ingredientMaster.findUniqueOrThrow({
      where: { name: '대파' },
    });
    await prisma.ingredientAlias.create({
      data: { alias: '옛날파이름', masterId: master.id },
    });
    await seedMasters(prisma);
    expect(
      await prisma.ingredientAlias.findUnique({
        where: { alias: '옛날파이름' },
      }),
    ).toBeNull();
  });

  it('게스트 ID 없이도 검색된다 (공용 데이터)', async () => {
    const res = await search('달걀').expect(200);
    expect(res.body[0]).toMatchObject({
      name: '계란',
      category: '알·유제품',
      shelfDays: 21,
    });
    expect(res.body[0].aliases).toContain('달걀');
    expect(res.body[0].aliases).not.toContain('계란');
  });

  it('정확히 맞는 재료가 맨 앞 (파 → 대파)', async () => {
    const res = await search('파').expect(200);
    expect(res.body[0].name).toBe('대파');
    expect(res.body.length).toBeLessThanOrEqual(20);
  });

  it('빈 검색어는 빈 배열', async () => {
    const res = await search('  ').expect(200);
    expect(res.body).toEqual([]);
  });

  it('q가 두 번 오면 400', async () => {
    const res = await request(app.getHttpServer())
      .get('/ingredient-masters?q=파&q=마늘')
      .expect(400);
    expect(res.body).toEqual({ message: expect.any(String) });
  });
});
