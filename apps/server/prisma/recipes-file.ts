import { join } from 'node:path';

/** 수집한 레시피 200개 (npm run recipes:import가 쓰고 npm run db:seed가 읽는다). 공공데이터 식품안전나라 COOKRCP01 */
export const RECIPES_FILE = join(import.meta.dirname, 'recipes.json');
