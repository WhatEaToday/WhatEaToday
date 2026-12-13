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
      throw new BadRequestException('이름은 1~50자로 적어 주세요');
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

  /** 산 것 체크(checked)와 살 개수(quantity, 1~99 정수) 중 보낸 것만 바꾼다 (#109). 개수만 보내도 된다 */
  @Patch(':id')
  update(
    @UserId() userId: string,
    @Param('id', ParseIdPipe) id: number,
    @Body() body: unknown,
  ): Promise<ShoppingItem> {
    const checked = field(body, 'checked');
    const quantity = field(body, 'quantity');
    if (checked === undefined && quantity === undefined) {
      throw new BadRequestException('checked나 quantity 중 하나는 보내 주세요');
    }
    if (checked !== undefined && typeof checked !== 'boolean') {
      throw new BadRequestException('checked는 true나 false로 보내 주세요');
    }
    if (
      quantity !== undefined &&
      !(
        Number.isInteger(quantity) &&
        (quantity as number) >= 1 &&
        (quantity as number) <= 99
      )
    ) {
      throw new BadRequestException('개수는 1~99 사이 정수로 보내 주세요');
    }
    return this.shopping.update(userId, id, {
      ...(checked !== undefined && { checked: checked as boolean }),
      ...(quantity !== undefined && { quantity: quantity as number }),
    });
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
