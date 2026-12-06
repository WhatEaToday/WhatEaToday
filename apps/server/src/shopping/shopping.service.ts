import { Injectable, NotFoundException } from '@nestjs/common';
import type { ShoppingItem } from '@whateatoday/shared';
import type { ShoppingItem as ShoppingRow } from '../generated/prisma/client.js';
import { toStandardName } from '../ingredient-masters/alias-map.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { pickMissing } from './pick-missing.js';

const toItem = (row: ShoppingRow): ShoppingItem => ({
  id: row.id,
  name: row.name,
  checked: row.checked,
  fromRecipeId: row.fromRecipeId,
});

const notFound = () => new NotFoundException('장보기 항목을 찾을 수 없습니다');

/** 장보기 (tasks.md B9). 모든 쿼리에 userId를 걸어 본인 것만 다룬다 */
@Injectable()
export class ShoppingService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<ShoppingItem[]> {
    const rows = await this.prisma.shoppingItem.findMany({
      where: { userId },
      orderBy: [{ checked: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map(toItem);
  }

  /** 이미 있는 재료(표준 이름 기준)면 새로 만들지 않고, 산 것으로 체크돼 있었으면 다시 살 것으로 되돌린다 */
  async add(userId: string, rawName: string): Promise<ShoppingItem> {
    const name = await toStandardName(this.prisma, rawName);
    const row = await this.prisma.shoppingItem.upsert({
      where: { userId_name: { userId, name } },
      update: { checked: false },
      create: { userId, name },
    });
    return toItem(row);
  }

  async setChecked(
    userId: string,
    id: string,
    checked: boolean,
  ): Promise<ShoppingItem> {
    const { count } = await this.prisma.shoppingItem.updateMany({
      where: { id, userId },
      data: { checked },
    });
    if (count === 0) throw notFound();
    // 바꾼 뒤 다시 읽기 전에 다른 요청이 지웠을 수 있다: 그때도 500이 아니라 404
    const row = await this.prisma.shoppingItem.findUnique({ where: { id } });
    if (!row) throw notFound();
    return toItem(row);
  }

  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.shoppingItem.deleteMany({
      where: { id, userId },
    });
    if (count === 0) throw notFound();
  }

  /** 레시피에서 부족한 재료를 한 번에 담고, 새로 담은 것만 돌려준다 */
  async addMissing(userId: string, recipeId: string): Promise<ShoppingItem[]> {
    const [recipe, fridge, list] = await Promise.all([
      this.prisma.recipe.findUnique({
        where: { id: recipeId },
        select: {
          ingredients: {
            select: { name: true },
            orderBy: { id: 'asc' },
          },
        },
      }),
      this.prisma.ingredient.findMany({
        where: { userId },
        select: { name: true },
      }),
      this.prisma.shoppingItem.findMany({
        where: { userId },
        select: { name: true },
      }),
    ]);
    if (!recipe) throw new NotFoundException('레시피를 찾을 수 없습니다');
    const names = pickMissing(
      recipe.ingredients.map((i) => i.name),
      new Set(fridge.map((i) => i.name)),
      new Set(list.map((i) => i.name)),
    );
    // skipDuplicates: 같은 버튼을 두 번 빨리 눌러도 (userId, name) 유일 제약으로 한 번만 담긴다
    const rows = await this.prisma.shoppingItem.createManyAndReturn({
      data: names.map((name) => ({ userId, name, fromRecipeId: recipeId })),
      skipDuplicates: true,
    });
    return rows.map(toItem);
  }
}
