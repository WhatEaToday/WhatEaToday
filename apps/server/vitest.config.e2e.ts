import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // e2e 파일들이 같은 DB에 마스터 재료('계란' 등)를 넣는다. 동시에 돌면 upsert끼리 부딪혀 P2002가 나서 한 파일씩 돌린다
    fileParallelism: false,
  },
});
