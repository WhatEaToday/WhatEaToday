-- AlterTable
ALTER TABLE "RecipeIngredient" ADD COLUMN     "raw" TEXT;

-- CreateTable
CREATE TABLE "IngredientMaster" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,

    CONSTRAINT "IngredientMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IngredientAlias" (
    "id" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "masterId" TEXT NOT NULL,

    CONSTRAINT "IngredientAlias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "IngredientMaster_name_key" ON "IngredientMaster"("name");

-- CreateIndex
CREATE UNIQUE INDEX "IngredientAlias_alias_key" ON "IngredientAlias"("alias");

-- CreateIndex
CREATE INDEX "IngredientAlias_masterId_idx" ON "IngredientAlias"("masterId");

-- AddForeignKey
ALTER TABLE "IngredientAlias" ADD CONSTRAINT "IngredientAlias_masterId_fkey" FOREIGN KEY ("masterId") REFERENCES "IngredientMaster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

