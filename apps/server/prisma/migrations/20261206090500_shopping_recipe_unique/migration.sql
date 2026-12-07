-- CreateIndex
CREATE UNIQUE INDEX "ShoppingItem_userId_name_key" ON "ShoppingItem"("userId", "name");

-- AddForeignKey
ALTER TABLE "ShoppingItem" ADD CONSTRAINT "ShoppingItem_fromRecipeId_fkey" FOREIGN KEY ("fromRecipeId") REFERENCES "Recipe"("id") ON DELETE SET NULL ON UPDATE CASCADE;
