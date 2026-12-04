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
});
