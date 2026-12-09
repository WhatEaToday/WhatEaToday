import { Controller, Get, Query } from '@nestjs/common';
import type { IngredientMaster } from '@whateatoday/shared';
import { Public } from '../users/current-user.guard.js';
import {
  IngredientMastersService,
  parseQuery,
  parseTypo,
} from './ingredient-masters.service.js';

@Controller('ingredient-masters')
export class IngredientMastersController {
  constructor(private readonly masters: IngredientMastersService) {}

  /** 재료 이름 자동완성. 모두가 같이 쓰는 표라 게스트 ID 없이 부를 수 있다 (게스트 발급 전에 불려도 401이 안 나게) */
  @Public()
  @Get()
  search(
    @Query('q') q: unknown,
    @Query('typo') typo: unknown,
  ): Promise<IngredientMaster[]> | [] {
    const query = parseQuery(q);
    const useTypos = parseTypo(typo);
    return query ? this.masters.search(query, useTypos) : [];
  }
}
