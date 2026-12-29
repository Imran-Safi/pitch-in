import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['test/global-setup.ts'],
    // Each file starts the app, which runs migrations; in parallel they would race on one database.
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      // Same Postgres as development, separate database that global-setup recreates on every run.
      DATABASE_URL: 'postgres://pitchin:pitchin@localhost:5433/pitchin_test',
    },
  },
});
