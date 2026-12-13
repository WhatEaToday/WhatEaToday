import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { seedMasters } from './../src/ingredient-masters/seed-masters.js';
import { toStandardName } from './../src/ingredient-masters/alias-map.js';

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

  const all = () =>
    prisma.ingredientMaster.findMany({
      orderBy: { name: 'asc' },
      select: { name: true, category: true, shelfDays: true, aliases: true },
    });

  it('시드를 두 번 돌려도 같은 결과 (멱등)', async () => {
    const before = await all();
    await seedMasters(prisma);
    expect(await all()).toEqual(before);
  });

  it('별칭과 표준 이름 모두 표준 이름으로 바뀐다 (달걀 → 계란, 대파 → 대파)', async () => {
    expect(await toStandardName(prisma, '달걀')).toBe('계란');
    expect(await toStandardName(prisma, '대파')).toBe('대파');
    expect(await toStandardName(prisma, '없는재료')).toBe('없는재료');
  });

  it('시드에서 뺀 별칭은 다시 돌리면 지워진다', async () => {
    await prisma.ingredientMaster.update({
      where: { name: '대파' },
      data: { aliases: { push: '옛날파이름' } },
    });
    await seedMasters(prisma);
    const master = await prisma.ingredientMaster.findUniqueOrThrow({
      where: { name: '대파' },
    });
    expect(master.aliases).not.toContain('옛날파이름');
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

  it('오타도 찾고, 응답에 오타 칸은 없다 (ㄷ라걀 → 계란, dndb → 우유)', async () => {
    expect((await search('ㄷ라걀').expect(200)).body[0].name).toBe('계란');
    const res = await search('dndb').expect(200);
    expect(res.body.map((m: { name: string }) => m.name)).toEqual(['우유']);
    expect(res.body[0]).not.toHaveProperty('typos');
  });

  it('typo=false면 오타 찾기를 끈다, 글자가 맞는 재료는 그대로 (#64)', async () => {
    const get = (qs: string) =>
      request(app.getHttpServer()).get(`/ingredient-masters?${qs}`);
    const off = await get(
      `q=${encodeURIComponent('ㄷ라걀')}&typo=false`,
    ).expect(200);
    expect(off.body).toEqual([]);
    const on = await get(`q=${encodeURIComponent('ㄷ라걀')}&typo=true`).expect(
      200,
    );
    expect(on.body[0].name).toBe('계란');
    const exact = await get(
      `q=${encodeURIComponent('달걀')}&typo=false`,
    ).expect(200);
    expect(exact.body[0].name).toBe('계란');
    // 영문 자판 오타 칸도 끈다
    expect((await get('q=dndb&typo=false').expect(200)).body).toEqual([]);
  });

  it('typo가 true·false가 아니거나 두 번 오면 400', async () => {
    const get = (qs: string) =>
      request(app.getHttpServer()).get(`/ingredient-masters?q=a&${qs}`);
    const res = await get('typo=abc').expect(400);
    expect(res.body).toEqual({ message: expect.any(String) });
    await get('typo=false&typo=false').expect(400);
    await get('typo=').expect(400);
    // 검색어가 없어도 잘못된 typo는 400
    await request(app.getHttpServer())
      .get('/ingredient-masters?typo=abc')
      .expect(400);
  });

  it('글자가 맞는 재료가 있으면 오타 후보는 섞지 않는다 (배추에 부추 없음)', async () => {
    const res = await search('배추').expect(200);
    expect(res.body.map((m: { name: string }) => m.name)).not.toContain('부추');
  });

  it('종류를 안 적은 이름(치즈·버섯·멸치·떡·육수)은 자동완성에 띄우지 않고 종류만 보여 준다', async () => {
    const namesOf = async (q: string) =>
      ((await search(q).expect(200)).body as { name: string }[]).map(
        (m) => m.name,
      );
    expect(await namesOf('치즈')).toEqual(['모짜렐라치즈', '슬라이스치즈']);
    expect(await namesOf('떡')).toEqual(['떡국떡', '떡볶이떡', '가래떡']);
    expect(await namesOf('멸치')).toEqual(['멸치육수', '국물용멸치', '잔멸치']);
    expect(await namesOf('버섯')).not.toContain('버섯');
    expect(await namesOf('버섯')).toContain('표고버섯');
    expect(await namesOf('육수')).not.toContain('육수');
    expect(await namesOf('육수')).toContain('닭육수');
    expect(await namesOf('육수')).toContain('채수');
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
