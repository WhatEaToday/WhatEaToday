import { Controller, Get } from '@nestjs/common';
import type { RecommendResponse } from '@whateatoday/shared';
import { toDateString } from '../ingredients/ingredient-input.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toParts } from '../recipes/recipe-parts.js';
import { UserId } from '../users/current-user.guard.js';
import { recommend } from './recommend.js';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 내 냉장고 재료로 만들 수 있는 요리 (tasks.md B7) */
@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@UserId() userId: string): Promise<RecommendResponse> {
    const [fridge, recipes] = await Promise.all([
      this.prisma.ingredient.findMany({
        where: { userId },
        select: { name: true, expiryDate: true },
      }),
      // shortcut: 레시피 200개를 매번 다 읽는다. 수천 개로 늘면 재료 이름으로 먼저 거른다
      this.prisma.recipe.findMany({
        select: {
          id: true,
          title: true,
          imageUrl: true,
          ingredients: true,
        },
      }),
    ]);
    // 유통기한 '오늘'은 한국 날짜 기준 (서버는 UTC)
    const today = new Date(Date.now() + KST_OFFSET_MS)
      .toISOString()
      .slice(0, 10);
    return recommend(
      fridge.map((i) => ({
        name: i.name,
        expiryDate: i.expiryDate ? toDateString(i.expiryDate) : null,
      })),
      recipes.map((r) => ({
        ...r,
        id: String(r.id),
        ingredients: toParts(r.ingredients),
      })),
      today,
    );
  }
}
