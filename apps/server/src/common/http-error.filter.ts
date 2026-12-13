import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

/**
 * DB에 잠깐 못 붙는 오류. Prisma: P1001 닿지 않음, P1002 시간 초과, P1017 끊김, P2024 연결 대기 초과.
 * pg: 57P01 DB가 내려감(Neon 재시작), 57P03 아직 못 받음, ECONNRESET 끊김.
 * 연결 시간 초과(connectionTimeoutMillis)는 코드 없이 "Connection terminated ..." 메시지로 온다 (로컬에서 확인)
 */
const DB_UNAVAILABLE = new Set<unknown>([
  'P1001',
  'P1002',
  'P1017',
  'P2024',
  '57P01',
  '57P03',
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
]);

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
  // IPv4·IPv6를 다 실패하면 pg가 AggregateError로 묶어 던진다: 안쪽 errors의 code도 본다
  const e = exception as {
    code?: unknown;
    message?: unknown;
    errors?: unknown;
  } | null;
  const inner = Array.isArray(e?.errors)
    ? (e.errors as { code?: unknown }[]).map((x) => x?.code)
    : [];
  if (
    [e?.code, ...inner].some((c) => DB_UNAVAILABLE.has(c)) ||
    /Connection terminated/.test(String(e?.message))
  ) {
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
