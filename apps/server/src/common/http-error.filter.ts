import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

/** Prisma 연결 오류 코드: P1001 DB에 닿지 않음, P1002 연결 시간 초과, P1017 연결이 끊김, P2024 연결 대기 시간 초과 */
const DB_UNAVAILABLE = new Set<unknown>(['P1001', 'P1002', 'P1017', 'P2024']);

/** 모든 에러 응답을 { message } 한 가지 모양으로 맞춘다 (tasks.md B2). 앱은 message만 보여 주면 된다. */
export function toErrorResponse(exception: unknown): {
  status: number;
  body: { message: string };
} {
  if (exception instanceof HttpException) {
    const res = exception.getResponse();
    const raw =
      typeof res === 'string' ? res : (res as { message?: unknown }).message;
    const message = Array.isArray(raw)
      ? raw.join(', ')
      : typeof raw === 'string'
        ? raw
        : exception.message;
    return { status: exception.getStatus(), body: { message } };
  }
  // DB에 잠깐 못 붙을 때(Neon이 쉬다 깨는 중 등): 고장이 아니라 다시 하면 되는 일이라 503으로 알린다
  if (DB_UNAVAILABLE.has((exception as { code?: unknown } | null)?.code)) {
    return {
      status: 503,
      body: {
        message: '잠시 연결이 늦어지고 있어요. 조금 뒤 다시 시도해 주세요',
      },
    };
  }
  // 예상 못 한 에러의 내용(DB 주소 등)은 밖으로 보내지 않고 서버 로그에만 남긴다
  return { status: 500, body: { message: '서버 오류가 발생했습니다' } };
}

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const { status, body } = toErrorResponse(exception);
    if (status >= 500) this.logger.error(exception);
    host.switchToHttp().getResponse<Response>().status(status).json(body);
  }
}
