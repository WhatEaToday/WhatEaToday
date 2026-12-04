import { Module } from '@nestjs/common';
import { IngredientMastersController } from './ingredient-masters.controller.js';
import { IngredientMastersService } from './ingredient-masters.service.js';

@Module({
  controllers: [IngredientMastersController],
  providers: [IngredientMastersService],
})
export class IngredientMastersModule {}
