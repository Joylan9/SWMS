import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Test files share one PostgreSQL database, so run them one after another.
    fileParallelism: false,
  },
});
