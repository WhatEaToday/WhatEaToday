import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { HttpErrorFilter } from './common/http-error.filter.js';
import { HealthController } from './health/health.controller.js';
import { IngredientMastersModule } from './ingredient-masters/ingredient-masters.module.js';
import { IngredientsModule } from './ingredients/ingredients.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RecipesModule } from './recipes/recipes.module.js';
import { RecommendationsModule } from './recommendations/recommendations.module.js';
import { ShoppingModule } from './shopping/shopping.module.js';
import { CurrentUserGuard } from './users/current-user.guard.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UsersModule,
    AuthModule,
    IngredientsModule,
    IngredientMastersModule,
    RecipesModule,
    RecommendationsModule,
    ShoppingModule,
  ],
  controllers: [HealthController],
  providers: [
    // 모든 API가 기본으로 게스트 ID를 요구한다. 예외는 @Public()
    { provide: APP_GUARD, useClass: CurrentUserGuard },
    // 모든 에러를 { message }로. main.ts가 아니라 여기 둬야 e2e 테스트에도 적용된다
    { provide: APP_FILTER, useClass: HttpErrorFilter },
  ],
})
export class AppModule {}
