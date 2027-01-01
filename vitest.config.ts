import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const sourceDirectory = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': sourceDirectory,
    },
  },
  test: {
    environment: 'node',
    include: [
      'src/lib/__tests__/parent-learning.test.mjs',
      'src/lib/__tests__/reports.test.mjs',
    ],
  },
});
