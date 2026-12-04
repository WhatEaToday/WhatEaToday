import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service.js';
import { IngredientsService } from './ingredients.service.js';

describe('IngredientsService.update', () => {
  it('수정한 직후 다른 요청이 지워 다시 읽을 때 없으면 500이 아니라 404 (PR #16 리뷰)', async () => {
    const prisma = {
      ingredient: {
        updateMany: () => Promise.resolve({ count: 1 }),
        findUnique: () => Promise.resolve(null),
      },
    } as unknown as PrismaService;

    await expect(
      new IngredientsService(prisma).update('u1', 'i1', { quantity: 2 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
