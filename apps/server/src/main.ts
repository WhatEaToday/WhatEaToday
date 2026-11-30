import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // 앱(Expo 웹 미리보기 포함)에서 호출할 수 있게 허용한다. 배포 전에 도메인을 좁힌다.
  app.enableCors();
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
