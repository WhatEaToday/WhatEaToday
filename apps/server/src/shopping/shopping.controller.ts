import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import type { ShoppingItem } from '@whateatoday/shared';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { UserId } from '../users/current-user.guard.js';
import { ShoppingService } from './shopping.service.js';

const field = (body: unknown, key: string): unknown =>
  typeof body === 'object' && body !== null
    ? (body as Record<string, unknown>)[key]
    : undefined;

/** 장보기 목록 (tasks.md B9). 모든 요청은 X-User-Id의 본인 목록만 다룬다 */
@Controller('shopping-items')
export class ShoppingController {
  constructor(private readonly shopping: ShoppingService) {}

  @Get()
  list(@UserId() userId: string): Promise<ShoppingItem[]> {
    return this.shopping.list(userId);
  }

  @Post()
  add(@UserId() userId: string, @Body() body: unknown): Promise<ShoppingItem> {
    const raw = field(body, 'name');
    const name = typeof raw === 'string' ? raw.trim() : '';
    if (name.length === 0 || name.length > 50) {
      throw new BadRequestException('이름은(는) 1~50자로 보내 주세요');
    }
    return this.shopping.add(userId, name);
  }

  // 경로가 ':id'보다 먼저 와야 'from-recipe'가 id로 읽히지 않는다
  @Post('from-recipe/:recipeId')
  addMissing(
    @UserId() userId: string,
    @Param('recipeId', ParseIdPipe) recipeId: number,
  ): Promise<ShoppingItem[]> {
    return this.shopping.addMissing(userId, recipeId);
  }

  @Patch(':id')
  setChecked(
    @UserId() userId: string,
    @Param('id', ParseIdPipe) id: number,
    @Body() body: unknown,
  ): Promise<ShoppingItem> {
    const checked = field(body, 'checked');
    if (typeof checked !== 'boolean') {
      throw new BadRequestException('checked는 true나 false로 보내 주세요');
    }
    return this.shopping.setChecked(userId, id, checked);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @UserId() userId: string,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<void> {
    return this.shopping.remove(userId, id);
  }
}
