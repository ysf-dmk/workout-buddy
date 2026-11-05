module.exports = {
  root: true,
  env: { node: true, es2022: true },
  extends: ['standard'],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  overrides: [{ files: ['test/**/*.js'], globals: { describe: 'readonly', it: 'readonly', expect: 'readonly', beforeAll: 'readonly', afterAll: 'readonly', beforeEach: 'readonly' } }],
  ignorePatterns: ['coverage/', 'node_modules/']
}
