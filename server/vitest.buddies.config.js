import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globalSetup: ['./test/buddies-postgres-setup.js'],
    include: ['test/unit/buddies.test.js', 'test/integration/buddies.test.js', 'test/admin.test.js'],
    coverage: {
      include: [
        'src/controllers/buddies.controller.js',
        'src/lib/matching.js',
        'src/models/buddy.model.js',
        'src/routes/buddies.js',
        'src/services/buddy.js',
        'src/validators/buddies.js'
      ],
      reporter: ['text'],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 }
    }
  }
})
