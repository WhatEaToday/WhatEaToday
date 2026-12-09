-- 자모 비교로 못 잡는 오타(영문 자판 등)를 표준 재료에 적어 두는 칸. 시드가 채운다
-- AlterTable
ALTER TABLE "IngredientMaster" ADD COLUMN     "typos" TEXT[] DEFAULT ARRAY[]::TEXT[];

