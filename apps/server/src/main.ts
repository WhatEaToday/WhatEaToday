import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // 앱(Expo 웹 미리보기 포함)에서 호출할 수 있게 허용한다. 배포 전에 도메인을 좁힌다.
  app.enableCors();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
