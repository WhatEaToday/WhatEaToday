import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import type { Recipe } from '@whateatoday/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { UserId } from '../users/current-user.guard.js';
import { imageCreditFor } from './home-recipes.js';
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
          sourceId: true,
          title: true,
          imageUrl: true,
          steps: true,
          ingredients: true,
        },
      }),
      this.prisma.ingredient.findMany({
        where: { userId },
        select: { id: true, name: true },
        orderBy: { id: 'asc' },
      }),
    ]);
    if (!row) throw new NotFoundException('레시피를 찾을 수 없습니다');
    const { sourceId, ...recipe } = row;
    return {
      ...toRecipeDetail(
        { ...recipe, ingredients: toParts(recipe.ingredients) },
        fridge,
      ),
      imageCredit: imageCreditFor(sourceId),
    };
  }
}
