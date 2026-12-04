import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/birim/**/*.test.ts'],
    environment: 'node',
  },
});
