import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { INGREDIENT_PHOTOS } from './ingredientPhotos.ts';

// 오타가 있으면 냉장고에 깨진 사진이 뜬다
test('사진 표와 public/ingredients 파일이 서로 맞는다', () => {
  const dir = new URL('../../public/ingredients/', import.meta.url);
  const files = Object.values(INGREDIENT_PHOTOS).map((f) => `${f}.webp`);
  assert.ok(files.every((f) => existsSync(new URL(f, dir))));
  assert.deepEqual(readdirSync(dir).sort(), [...new Set(files)].sort());
});
