import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { BASIC_INGREDIENTS } from './../src/recommendations/recommend.js';

describe('로그인 API (e2e, B10)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();
  const newGuest = async () => {
    const res = await request(server()).post('/users/guest').expect(201);
    return res.body.id as string;
  };
  const guest = (id: string) => ({ 'X-User-Id': id });
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
  const newEmail = () => `user-${randomUUID().slice(0, 8)}@example.com`;
  const signup = (id: string, email: string, password = 'password123') =>
    request(server())
      .post('/auth/signup')
      .set(guest(id))
      .send({ email, password, nickname: '민수' });

  it('가입하면 게스트 데이터가 그대로 이어지고, 그 뒤로는 게스트 ID만으로 못 들어온다', async () => {
    const id = await newGuest();
    await request(server())
      .post('/ingredients')
      .set(guest(id))
      .send({
        name: '두부',
        quantity: 1,
        unit: '모',
        storage: 'FRIDGE',
        expiryDate: null,
      })
      .expect(201);

    const email = newEmail();
    const res = await signup(id, email).expect(201);
    expect(res.body.user).toEqual({ id, email, nickname: '민수' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');

    // 게스트 id를 알아도 헤더만으로는 401
    await request(server()).get('/ingredients').set(guest(id)).expect(401);
    // 토큰이면 같은 데이터
    const list = await request(server())
      .get('/ingredients')
      .set(bearer(res.body.token))
      .expect(200);
    expect(
      list.body
        .map((i: { name: string }) => i.name)
        .filter((n: string) => !BASIC_INGREDIENTS.has(n)),
    ).toEqual(['두부']);
  });

  it('로그인: 이메일 대소문자 무시, 틀리면 이유를 구분하지 않고 401', async () => {
    const email = newEmail();
    await signup(await newGuest(), email).expect(201);

    const ok = await request(server())
      .post('/auth/login')
      .send({ email: `  ${email.toUpperCase()} `, password: 'password123' })
      .expect(200);
    const me = await request(server())
      .get('/auth/me')
      .set(bearer(ok.body.token))
      .expect(200);
    expect(me.body).toEqual(ok.body.user);

    const wrong = await request(server())
      .post('/auth/login')
      .send({ email, password: 'password124' })
      .expect(401);
    const unknown = await request(server())
      .post('/auth/login')
      .send({ email: newEmail(), password: 'password123' })
      .expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('같은 이메일로 또 가입하거나, 이미 가입한 계정이 다시 가입하면 409', async () => {
    const email = newEmail();
    const first = await signup(await newGuest(), email).expect(201);
    await signup(await newGuest(), email.toUpperCase()).expect(409);
    await request(server())
      .post('/auth/signup')
      .set(bearer(first.body.token))
      .send({ email: newEmail(), password: 'password123', nickname: '민수' })
      .expect(409);
  });

  it('입력이 틀리면 400', async () => {
    const id = await newGuest();
    await signup(id, 'not-an-email').expect(400);
    await signup(id, newEmail(), 'short').expect(400);
  });

  it('실패 횟수는 CF-Connecting-IP(실제 접속 IP)별로 센다 (#44 리뷰)', async () => {
    const email = newEmail();
    await signup(await newGuest(), email).expect(201);
    const from = (ip: string) =>
      request(server())
        .post('/auth/login')
        .set('CF-Connecting-IP', ip)
        .send({ email, password: 'wrong-password' });
    for (let i = 0; i < 5; i++) await from('203.0.113.1').expect(401);
    await from('203.0.113.1').expect(429);
    // 다른 사람(다른 IP)은 내 실패 때문에 잠기지 않는다
    await from('203.0.113.2').expect(401);
  });

  it('IP를 바꿔 가며 틀려도 이메일 하나당 20번에서 막되, 본인은 잠기지 않는다 (보안 검토)', async () => {
    const email = newEmail();
    await signup(await newGuest(), email).expect(201);
    const from = (ip: string) =>
      request(server())
        .post('/auth/login')
        .set('CF-Connecting-IP', ip)
        .send({ email, password: 'wrong-password' });
    for (let i = 1; i <= 20; i++) await from(`198.51.100.${i}`).expect(401);
    // 이미 틀린 IP는 이메일 상한(20)에 걸린다
    await from('198.51.100.1').expect(429);
    // 처음 오는 IP의 본인은 맞는 비밀번호로 들어온다 (남이 일부러 틀려 내 계정을 잠그지 못함)
    await request(server())
      .post('/auth/login')
      .set('CF-Connecting-IP', '192.0.2.10')
      .send({ email, password: 'password123' })
      .expect(200);
  });

  it('IP 모양이 아닌 CF-Connecting-IP는 무시한다 (메모리 키우기 방지, 보안 검토)', async () => {
    const email = newEmail();
    await signup(await newGuest(), email).expect(201);
    const junk = (n: number) =>
      request(server())
        .post('/auth/login')
        .set('CF-Connecting-IP', 'x'.repeat(5000 + n))
        .send({ email, password: 'wrong-password' });
    // 값이 매번 달라도 무시되고 같은 실제 IP로 세서 5번 뒤 막힌다
    for (let i = 0; i < 5; i++) await junk(i).expect(401);
    await junk(9).expect(429);
  });

  it('가입은 IP당 10분에 20번까지, 21번째는 429 (scrypt CPU 소모·이메일 훑기 방지)', async () => {
    const id = await newGuest();
    const from = () =>
      request(server())
        .post('/auth/signup')
        .set({ ...guest(id), 'CF-Connecting-IP': '203.0.113.50' })
        .send({
          email: 'not-an-email',
          password: 'password123',
          nickname: '민수',
        });
    for (let i = 0; i < 20; i++) await from().expect(400);
    await from().expect(429);
  });

  it('게스트 발급은 IP당 10분에 60번까지, 61번째는 429', async () => {
    const from = () =>
      request(server())
        .post('/users/guest')
        .set('CF-Connecting-IP', '203.0.113.60');
    for (let i = 0; i < 60; i++) await from().expect(201);
    await from().expect(429);
    // 다른 IP는 영향 없음
    await request(server())
      .post('/users/guest')
      .set('CF-Connecting-IP', '203.0.113.61')
      .expect(201);
  });

  it('5번 틀리면 맞는 비밀번호도 429', async () => {
    const email = newEmail();
    await signup(await newGuest(), email).expect(201);
    for (let i = 0; i < 5; i++) {
      await request(server())
        .post('/auth/login')
        .send({ email, password: 'wrong-password' })
        .expect(401);
    }
    await request(server())
      .post('/auth/login')
      .send({ email, password: 'password123' })
      .expect(429);
  });

  it('잘못된 토큰은 게스트로 넘어가지 않고 401', async () => {
    const id = await newGuest();
    await request(server())
      .get('/ingredients')
      .set({ ...guest(id), Authorization: 'Bearer abc.def.ghi' })
      .expect(401);
    await request(server())
      .get('/ingredients')
      .set({ Authorization: 'Basic xyz' })
      .expect(401);
  });

  it('게스트도 /auth/me로 자기 정보를 본다 (email null)', async () => {
    const id = await newGuest();
    const res = await request(server())
      .get('/auth/me')
      .set(guest(id))
      .expect(200);
    expect(res.body).toEqual({ id, email: null, nickname: '게스트' });
  });

  it('리프레시 토큰으로 재발급하면 새 쌍을 받고, 옛 리프레시 토큰은 재사용 불가(401)', async () => {
    const email = newEmail();
    const signed = await signup(await newGuest(), email).expect(201);
    expect(typeof signed.body.refreshToken).toBe('string');

    const refreshed = await request(server())
      .post('/auth/refresh')
      .send({ refreshToken: signed.body.refreshToken })
      .expect(200);
    expect(refreshed.body.token).toBeTruthy();
    expect(refreshed.body.refreshToken).toBeTruthy();
    expect(refreshed.body.refreshToken).not.toBe(signed.body.refreshToken);

    // 새 액세스 토큰으로 /auth/me 조회 성공
    const me = await request(server())
      .get('/auth/me')
      .set(bearer(refreshed.body.token))
      .expect(200);
    expect(me.body.email).toBe(email);

    // 이미 쓴 옛 리프레시 토큰은 401
    await request(server())
      .post('/auth/refresh')
      .send({ refreshToken: signed.body.refreshToken })
      .expect(401);

    // 없는/잘못된 리프레시 토큰도 401
    await request(server())
      .post('/auth/refresh')
      .send({ refreshToken: 'not-a-valid-refresh-token-value' })
      .expect(401);
  });

  it('로그아웃하면 리프레시 토큰이 폐기되어 재발급이 401이 된다', async () => {
    const email = newEmail();
    const signed = await signup(await newGuest(), email).expect(201);

    await request(server())
      .post('/auth/logout')
      .send({ refreshToken: signed.body.refreshToken })
      .expect(204);

    await request(server())
      .post('/auth/refresh')
      .send({ refreshToken: signed.body.refreshToken })
      .expect(401);
  });

  it('같은 IP가 맞지 않는 토큰으로 로그아웃 제한을 채워도 진짜 토큰은 지워진다', async () => {
    const signed = await signup(await newGuest(), newEmail()).expect(201);
    const ip = {
      'CF-Connecting-IP': `203.0.113.${Math.floor(Math.random() * 250) + 1}`,
    };
    const bad = () =>
      request(server())
        .post('/auth/logout')
        .set(ip)
        .send({ refreshToken: `bad-token-${randomUUID()}` });
    for (let i = 0; i < 60; i++) await bad().expect(204);
    await bad().expect(429);

    await request(server())
      .post('/auth/logout')
      .set(ip)
      .send({ refreshToken: signed.body.refreshToken })
      .expect(204);
    await request(server())
      .post('/auth/refresh')
      .send({ refreshToken: signed.body.refreshToken })
      .expect(401);
  });
});
