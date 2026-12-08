-- 표 7개 → 5개: 레시피 재료는 Recipe.ingredients(JSON 배열), 별칭은 IngredientMaster.aliases(문자열 배열)로.
-- 옮기지 않고 버린다: 바로 앞 migration이 이미 비웠고, 배포 뒤 npm run db:seed 가 다시 채운다.

-- DropForeignKey
ALTER TABLE "RecipeIngredient" DROP CONSTRAINT "RecipeIngredient_recipeId_fkey";

-- DropForeignKey
ALTER TABLE "IngredientAlias" DROP CONSTRAINT "IngredientAlias_masterId_fkey";

-- AlterTable
ALTER TABLE "Recipe" ADD COLUMN     "ingredients" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "IngredientMaster" ADD COLUMN     "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- DropTable
DROP TABLE "RecipeIngredient";

-- DropTable
DROP TABLE "IngredientAlias";

