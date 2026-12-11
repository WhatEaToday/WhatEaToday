import { Injectable, NotFoundException } from '@nestjs/common';
import type { ShoppingItem } from '@whateatoday/shared';
import type { ShoppingItem as ShoppingRow } from '../generated/prisma/client.js';
import { toStandardName } from '../ingredient-masters/alias-map.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toParts } from '../recipes/recipe-parts.js';
import { ownedNames } from '../recommendations/recommend.js';
import { pickMissing } from './pick-missing.js';

const toItem = (row: ShoppingRow): ShoppingItem => ({
  id: String(row.id),
  name: row.name,
  checked: row.checked,
  fromRecipeId: row.fromRecipeId === null ? null : String(row.fromRecipeId),
});

const notFound = () => new NotFoundException('장보기 항목을 찾을 수 없습니다');

/** 장보기 (tasks.md B9). 모든 쿼리에 userId를 걸어 본인 것만 다룬다 */
@Injectable()
export class ShoppingService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<ShoppingItem[]> {
    const rows = await this.prisma.shoppingItem.findMany({
      where: { userId },
      // 한 번에 담은 재료는 createdAt이 같을 수 있어 id로 순서를 고정한다 (#43 리뷰)
      orderBy: [{ checked: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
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
    id: number,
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

  async remove(userId: string, id: number): Promise<void> {
    const { count } = await this.prisma.shoppingItem.deleteMany({
      where: { id, userId },
    });
    if (count === 0) throw notFound();
  }

  /**
   * 레시피에서 부족한 재료를 한 번에 담고, 이번에 담긴 것만 원문 순서로 돌려준다.
   * 산 것으로 체크된 채 목록에 남은 재료는 새로 만들지 않고 체크를 풀어 다시 살 것으로 돌린다 (#43 리뷰)
   */
  async addMissing(userId: string, recipeId: number): Promise<ShoppingItem[]> {
    const [recipe, fridge, list] = await Promise.all([
      this.prisma.recipe.findUnique({
        where: { id: recipeId },
        select: { ingredients: true },
      }),
      this.prisma.ingredient.findMany({
        where: { userId },
        select: { name: true },
      }),
      this.prisma.shoppingItem.findMany({
        where: { userId },
        select: { name: true, checked: true },
      }),
    ]);
    if (!recipe) throw new NotFoundException('레시피를 찾을 수 없습니다');
    const names = pickMissing(
      toParts(recipe.ingredients).map((i) => i.name),
      ownedNames(fridge.map((i) => i.name)),
      new Set(list.filter((i) => !i.checked).map((i) => i.name)),
    );
    const checked = new Set(list.filter((i) => i.checked).map((i) => i.name));
    const [reopened, created] = await Promise.all([
      this.prisma.shoppingItem.updateManyAndReturn({
        where: {
          userId,
          checked: true,
          name: { in: names.filter((n) => checked.has(n)) },
        },
        data: { checked: false },
      }),
      // skipDuplicates: 같은 버튼을 두 번 빨리 눌러도 (userId, name) 유일 제약으로 한 번만 담긴다
      this.prisma.shoppingItem.createManyAndReturn({
        data: names
          .filter((n) => !checked.has(n))
          .map((name) => ({ userId, name, fromRecipeId: recipeId })),
        skipDuplicates: true,
      }),
    ]);
    const byName = new Map([...reopened, ...created].map((r) => [r.name, r]));
    return names.flatMap((n) => {
      const row = byName.get(n);
      return row ? [toItem(row)] : [];
    });
  }
}
