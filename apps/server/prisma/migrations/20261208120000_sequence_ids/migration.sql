-- id를 UUID에서 순번으로 (User는 UUID 유지: X-User-Id로 쓰여 순번이면 남의 id를 짐작할 수 있다).
-- 기존 UUID를 숫자로 옮길 수 없어 User를 뺀 표를 비운다. 배포 뒤 npm run db:seed 로 레시피·표준 재료를 다시 넣는다.
TRUNCATE TABLE "ShoppingItem", "Ingredient", "RecipeIngredient", "Recipe", "IngredientAlias", "IngredientMaster";


-- DropForeignKey
ALTER TABLE "RecipeIngredient" DROP CONSTRAINT "RecipeIngredient_recipeId_fkey";

-- DropForeignKey
ALTER TABLE "IngredientAlias" DROP CONSTRAINT "IngredientAlias_masterId_fkey";

-- DropForeignKey
ALTER TABLE "ShoppingItem" DROP CONSTRAINT "ShoppingItem_fromRecipeId_fkey";

-- AlterTable
ALTER TABLE "Ingredient" DROP CONSTRAINT "Ingredient_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "Ingredient_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "Recipe" DROP CONSTRAINT "Recipe_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "Recipe_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "RecipeIngredient" DROP CONSTRAINT "RecipeIngredient_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
DROP COLUMN "recipeId",
ADD COLUMN     "recipeId" INTEGER NOT NULL,
ADD CONSTRAINT "RecipeIngredient_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "IngredientMaster" DROP CONSTRAINT "IngredientMaster_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "IngredientMaster_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "IngredientAlias" DROP CONSTRAINT "IngredientAlias_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
DROP COLUMN "masterId",
ADD COLUMN     "masterId" INTEGER NOT NULL,
ADD CONSTRAINT "IngredientAlias_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "ShoppingItem" DROP CONSTRAINT "ShoppingItem_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
DROP COLUMN "fromRecipeId",
ADD COLUMN     "fromRecipeId" INTEGER,
ADD CONSTRAINT "ShoppingItem_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE INDEX "IngredientAlias_masterId_idx" ON "IngredientAlias"("masterId");

-- AddForeignKey
ALTER TABLE "RecipeIngredient" ADD CONSTRAINT "RecipeIngredient_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IngredientAlias" ADD CONSTRAINT "IngredientAlias_masterId_fkey" FOREIGN KEY ("masterId") REFERENCES "IngredientMaster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShoppingItem" ADD CONSTRAINT "ShoppingItem_fromRecipeId_fkey" FOREIGN KEY ("fromRecipeId") REFERENCES "Recipe"("id") ON DELETE SET NULL ON UPDATE CASCADE;
