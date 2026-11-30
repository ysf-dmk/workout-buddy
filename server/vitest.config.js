import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globalSetup: ['./test/global-setup.js'],
    testTimeout: 20000,
    hookTimeout: 120000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      exclude: ['src/index.js', 'src/seed/**'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 70 }
    }
  }
})
