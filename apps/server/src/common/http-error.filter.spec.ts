import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { toErrorResponse } from './http-error.filter.js';

describe('toErrorResponse', () => {
  it('HttpException은 상태 코드와 메시지를 그대로 쓴다', () => {
    expect(
      toErrorResponse(new NotFoundException('재료를 찾을 수 없습니다')),
    ).toEqual({
      status: 404,
      body: { message: '재료를 찾을 수 없습니다' },
    });
  });

  it('메시지가 여러 개면 한 문장으로 합친다', () => {
    expect(
      toErrorResponse(
        new BadRequestException(['이름이 없습니다', '수량이 잘못됐습니다']),
      ),
    ).toEqual({
      status: 400,
      body: { message: '이름이 없습니다, 수량이 잘못됐습니다' },
    });
  });

  it('메시지 없이 던진 HttpException도 message 하나만 준다', () => {
    const { status, body } = toErrorResponse(new UnauthorizedException());
    expect(status).toBe(401);
    expect(Object.keys(body)).toEqual(['message']);
    expect(body.message).toBe('Unauthorized');
  });

  it('예상하지 못한 에러는 500이고 내부 내용을 밖으로 보내지 않는다', () => {
    expect(toErrorResponse(new Error('DB password=secret 연결 실패'))).toEqual({
      status: 500,
      body: { message: '서버 오류가 발생했습니다' },
    });
  });

  it('DB에 잠깐 못 붙으면(Prisma P1001 등) 503과 다시 시도하라는 문구', () => {
    const down = Object.assign(new Error('Can not reach database at host'), {
      code: 'P1001',
    });
    expect(toErrorResponse(down)).toEqual({
      status: 503,
      body: {
        message: '잠시 연결이 늦어지고 있어요. 조금 뒤 다시 시도해 주세요',
      },
    });
    // 연결 시간 초과는 코드 없이 메시지로만 온다
    expect(
      toErrorResponse(
        new Error('Connection terminated due to connection timeout'),
      ).status,
    ).toBe(503);
    // DB가 아예 꺼져 연결을 거절하거나, IPv4·IPv6 둘 다 실패해 AggregateError로 묶여 와도 503
    expect(
      toErrorResponse(Object.assign(new Error(''), { code: 'ECONNREFUSED' }))
        .status,
    ).toBe(503);
    expect(
      toErrorResponse(
        new AggregateError([
          Object.assign(new Error('v6'), { code: 'ECONNREFUSED' }),
          Object.assign(new Error('v4'), { code: 'ETIMEDOUT' }),
        ]),
      ).status,
    ).toBe(503);
    // 다른 Prisma 오류(중복 등)는 그대로 500
    expect(
      toErrorResponse(Object.assign(new Error('x'), { code: 'P2002' })).status,
    ).toBe(500);
  });
});
