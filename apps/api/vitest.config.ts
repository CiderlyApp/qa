import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.{test,spec}.{ts,tsx,js,jsx}', 'test/**/*.e2e-{test,spec}.{ts,tsx,js,jsx}'],
  },
});