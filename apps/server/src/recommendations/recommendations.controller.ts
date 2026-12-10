import { Controller, Get } from '@nestjs/common';
import type { RecommendResponse } from '@whateatoday/shared';
import { toDateString } from '../ingredients/ingredient-input.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toParts } from '../recipes/recipe-parts.js';
import { UserId } from '../users/current-user.guard.js';
import { recommend } from './recommend.js';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
/** 한국 날짜 'YYYY-MM-DD' (서버는 UTC라 오전 0~9시가 어제로 잘리지 않게) */
const kstDate = (d: Date) =>
  new Date(d.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);

/** 내 냉장고 재료로 만들 수 있는 요리 (tasks.md B7) */
@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@UserId() userId: string): Promise<RecommendResponse> {
    const [fridge, recipes, masters] = await Promise.all([
      this.prisma.ingredient.findMany({
        where: { userId },
        select: {
          name: true,
          expiryDate: true,
          storage: true,
          createdAt: true,
        },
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
      // 부재료(양념) 판정과 유통기한 없는 재료의 보통 보관 일수 (93줄)
      this.prisma.ingredientMaster.findMany({
        select: { name: true, category: true, shelfDays: true },
      }),
    ]);
    return recommend(
      fridge.map((i) => ({
        name: i.name,
        expiryDate: i.expiryDate ? toDateString(i.expiryDate) : null,
        storage: i.storage,
        addedOn: kstDate(i.createdAt),
      })),
      recipes.map((r) => ({
        ...r,
        id: String(r.id),
        ingredients: toParts(r.ingredients),
      })),
      // 유통기한 '오늘'은 한국 날짜 기준
      kstDate(new Date()),
      new Map(masters.map((m) => [m.name, m])),
    );
  }
}
