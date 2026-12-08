import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import type { Ingredient } from '@whateatoday/shared';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { UserId } from '../users/current-user.guard.js';
import {
  type ParsedIngredientInput,
  parseIngredientInput,
} from './ingredient-input.js';
import { IngredientsService } from './ingredients.service.js';

/** 내 냉장고 재료 (tasks.md B4). 모든 요청은 X-User-Id의 본인 재료만 다룬다. */
@Controller('ingredients')
export class IngredientsController {
  constructor(private readonly ingredients: IngredientsService) {}

  @Get()
  list(@UserId() userId: string): Promise<Ingredient[]> {
    return this.ingredients.list(userId);
  }

  @Post()
  create(@UserId() userId: string, @Body() body: unknown): Promise<Ingredient> {
    return this.ingredients.create(
      userId,
      parseIngredientInput(body) as ParsedIngredientInput,
    );
  }

  @Patch(':id')
  update(
    @UserId() userId: string,
    @Param('id', ParseIdPipe) id: number,
    @Body() body: unknown,
  ): Promise<Ingredient> {
    return this.ingredients.update(
      userId,
      id,
      parseIngredientInput(body, { partial: true }),
    );
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @UserId() userId: string,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<void> {
    return this.ingredients.remove(userId, id);
  }
}
