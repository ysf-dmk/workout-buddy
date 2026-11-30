import { configDefaults, defineConfig } from 'vitest/config'

// Entities still on PostgreSQL during the MongoDB migration (Lab 7).
// Each owner deletes their entries when their story is merged; SCRUM-68 removes the lists.
const LEGACY_TESTS = [
  'test/admin.test.js',
  'test/buddies.test.js',
  'test/notifications.test.js',
  'test/nutrition-coach.test.js',
  'test/profile-exercises.test.js',
  'test/progress.test.js',
  'test/suggestions.test.js',
  'test/workouts.test.js',
  'test/unit.test.js'
]
const LEGACY_SOURCES = [
  'src/routes/admin.js',
  'src/routes/buddies.js',
  'src/routes/coach.js',
  'src/routes/jobs.js',
  'src/routes/exercises.js',
  'src/routes/notifications.js',
  'src/routes/nutrition.js',
  'src/routes/progress.js',
  'src/routes/suggestions.js',
  'src/routes/templates.js',
  'src/routes/workouts.js',
  'src/services/**',
  'src/lib/progression.js',
  'src/lib/streak.js',
  'src/lib/time.js',
  'src/lib/matching.js',
  'src/db/pool.js',
  'src/db/migrate.js',
  'src/db/seed.js'
]

export default defineConfig({
  test: {
    globalSetup: ['./test/global-setup.js'],
    setupFiles: ['./test/setup.js'],
    exclude: [...configDefaults.exclude, ...LEGACY_TESTS],
    testTimeout: 20000,
    hookTimeout: 120000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      exclude: ['src/index.js', 'src/seed/**', ...LEGACY_SOURCES],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 70 }
    }
  }
})
