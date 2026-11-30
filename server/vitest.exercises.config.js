import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['test/unit/exercises.test.js', 'test/integration/exercises.test.js'],
    coverage: {
      include: [
        'src/controllers/exercises.controller.js',
        'src/models/exercise.model.js',
        'src/routes/exercises.js',
        'src/validators/exercises.js'
      ],
      reporter: ['text'],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 }
    }
  }
})
