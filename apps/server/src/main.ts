import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // 모바일 웹(폰 브라우저, PC IP로 접속)에서 호출할 수 있게 허용한다. 배포 전에 도메인을 좁힌다.
  // 토큰은 쿠키가 아니라 헤더로 보내서 credentials는 끈다. maxAge: 사전 확인(OPTIONS)을 하루 동안 다시 보내지 않게
  app.enableCors({
    allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id'],
    maxAge: 86400,
  });
  // API 목록: http://localhost:3000/docs (개발용, 운영에선 끔. 요청·응답 모양의 기준은 packages/shared)
  const config = new DocumentBuilder().setTitle('WhatEatToday API').build();
  if (process.env.NODE_ENV !== 'production') {
    SwaggerModule.setup('docs', app, () =>
      SwaggerModule.createDocument(app, config),
    );
  }
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
