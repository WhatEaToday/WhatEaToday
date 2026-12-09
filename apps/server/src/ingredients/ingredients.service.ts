import { Injectable, NotFoundException } from '@nestjs/common';
import type { Ingredient } from '@whateatoday/shared';
import type { Ingredient as IngredientRow } from '../generated/prisma/client.js';
import { toStandardName } from '../ingredient-masters/alias-map.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  type ParsedIngredientInput,
  toDateString,
} from './ingredient-input.js';

const toIngredient = (row: IngredientRow): Ingredient => ({
  id: String(row.id),
  name: row.name,
  quantity: row.quantity,
  unit: row.unit,
  storage: row.storage,
  expiryDate: row.expiryDate ? toDateString(row.expiryDate) : null,
  createdAt: row.createdAt.toISOString(),
});

const notFound = () => new NotFoundException('재료를 찾을 수 없습니다');

@Injectable()
export class IngredientsService {
  constructor(private readonly prisma: PrismaService) {}

  private normalize(name: string): Promise<string> {
    return toStandardName(this.prisma, name);
  }

  async list(userId: string): Promise<Ingredient[]> {
    const rows = await this.prisma.ingredient.findMany({
      where: { userId },
      orderBy: [
        { expiryDate: { sort: 'asc', nulls: 'last' } },
        { createdAt: 'asc' },
      ],
    });
    return rows.map(toIngredient);
  }

  async create(
    userId: string,
    input: ParsedIngredientInput,
  ): Promise<Ingredient> {
    const row = await this.prisma.ingredient.create({
      data: { ...input, name: await this.normalize(input.name), userId },
    });
    return toIngredient(row);
  }

  // 남의 재료와 없는 재료를 구분하지 않고 404: where에 userId를 같이 걸어 본인 것만 바뀌게 한다
  async update(
    userId: string,
    id: number,
    input: Partial<ParsedIngredientInput>,
  ): Promise<Ingredient> {
    const data = input.name
      ? { ...input, name: await this.normalize(input.name) }
      : input;
    const { count } = await this.prisma.ingredient.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) throw notFound();
    // 바꾼 뒤 다시 읽기 전에 다른 요청이 지웠을 수 있다: 그때도 500이 아니라 404
    const row = await this.prisma.ingredient.findUnique({ where: { id } });
    if (!row) throw notFound();
    return toIngredient(row);
  }

  async remove(userId: string, id: number): Promise<void> {
    const { count } = await this.prisma.ingredient.deleteMany({
      where: { id, userId },
    });
    if (count === 0) throw notFound();
  }
}
