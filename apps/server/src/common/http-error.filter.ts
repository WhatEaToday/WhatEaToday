import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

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
