import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import type { Recipe } from '@whateatoday/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { ownedNames } from '../recommendations/recommend.js';
import { UserId } from '../users/current-user.guard.js';
import { toRecipeDetail } from './recipe-detail.js';
import { toParts } from './recipe-parts.js';

/** 레시피 상세 (tasks.md B8) */
@Controller('recipes')
export class RecipesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':id')
  async get(
    @UserId() userId: string,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<Recipe> {
    const [row, fridge] = await Promise.all([
      this.prisma.recipe.findUnique({
        where: { id },
        select: {
          id: true,
          title: true,
          imageUrl: true,
          steps: true,
          ingredients: true,
        },
      }),
      this.prisma.ingredient.findMany({
        where: { userId },
        select: { name: true },
      }),
    ]);
    if (!row) throw new NotFoundException('레시피를 찾을 수 없습니다');
    return toRecipeDetail(
      { ...row, ingredients: toParts(row.ingredients) },
      ownedNames(fridge.map((i) => i.name)),
    );
  }
}
