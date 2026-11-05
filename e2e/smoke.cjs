// End-to-end smoke test of the main user journey.
// Run with the API and the web app started: npx playwright@1 install chromium, then BASE_URL=http://localhost:5173 node e2e/smoke.cjs
const { chromium } = require('playwright')
const BASE = process.env.BASE_URL || 'http://localhost:5173'
;(async () => {
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const step = async (name, fn) => { try { await fn(); console.log('ok  ', name) } catch (e) { console.log('FAIL', name, e.message.split('\n')[0]); await p.screenshot({ path: `./e2e-fail-${name.replace(/\W/g, '')}.png` }); throw e } }
  await step('register', async () => {
    await p.goto(`${BASE}/register`)
    await p.fill('input[autocomplete=given-name]', 'Soukaina'); await p.fill('input[type=email]', `s${Date.now()}@demo.dev`); await p.fill('input[type=password]', 'password123')
    await p.getByRole('button', { name: 'Create account' }).click(); await p.waitForURL('**/onboarding')
  })
  await step('onboarding', async () => {
    await p.getByRole('button', { name: 'Get stronger' }).click()
    await p.getByRole('button', { name: /^Beginner/ }).click()
    for (const d of ['Monday', 'Wednesday', 'Friday']) await p.getByRole('button', { name: d }).click()
    await p.getByPlaceholder(/Basic-Fit/).fill('Basic-Fit La Défense')
    await p.getByRole('button', { name: 'Save profile' }).click(); await p.waitForURL(`${BASE}/`)
    await p.getByText('Start a streak today').waitFor()
  })
  await step('start workout + add exercise', async () => {
    await p.getByRole('button', { name: 'Start a workout' }).click(); await p.waitForURL('**/workout')
    await p.getByRole('button', { name: 'Add exercise' }).first().click()
    await p.getByLabel('Search exercises').fill('goblet')
    await p.getByRole('button', { name: /Goblet Squat/ }).click()
    await p.getByRole('article', { name: 'Goblet Squat' }).waitFor()
  })
  await step('log 2 sets, rest timer appears', async () => {
    await p.getByLabel('Weight Goblet Squat').fill('16')
    await p.getByLabel('Reps Goblet Squat').fill('12')
    await p.getByRole('button', { name: 'Add set: Goblet Squat' }).click()
    await p.locator('.set-table tbody tr').first().waitFor()
    await p.getByRole('button', { name: 'Add set: Goblet Squat' }).click()
    await p.waitForFunction(() => document.querySelectorAll('.set-table tbody tr').length === 2)
    await p.getByRole('button', { name: 'Rest timer' }).last().waitFor()
  })
  await step('edit a set', async () => {
    await p.getByRole('button', { name: 'Edit set 2' }).click()
    await p.getByRole('dialog').getByRole('textbox', { name: 'Reps' }).fill('10')
    await p.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
    await p.waitForFunction(() => document.querySelectorAll('.set-table tbody tr')[1]?.textContent.includes('10'))
  })
  await step('finish → summary → today plate', async () => {
    await p.getByRole('button', { name: 'Finish workout' }).click()
    await p.getByRole('dialog').getByLabel('Name').fill('Legs')
    await p.getByRole('dialog').getByRole('button', { name: 'Finish workout' }).click()
    await p.waitForURL('**/summary'); await p.getByText('Workout saved').waitFor()
    await p.getByRole('button', { name: 'Save as template' }).click()
    await p.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
    await p.getByText('Template saved').waitFor()
    await p.getByRole('link', { name: 'Back to today' }).click()
    await p.getByText('Trained today. Nice work.').waitFor()
  })
  await step('progress chart', async () => {
    await p.goto(`${BASE}/progress`); await p.getByRole('link', { name: /Goblet Squat/ }).first().click()
    await p.locator('svg.chart').waitFor()
  })
  await step('nutrition manual add', async () => {
    await p.goto(`${BASE}/nutrition`); await p.getByRole('button', { name: 'Add', exact: true }).click()
    await p.getByRole('button', { name: 'Add manually' }).click()
    await p.getByRole('dialog').getByLabel('Food', { exact: true }).fill('Banana'); await p.getByRole('dialog').getByLabel('Calories (kcal)', { exact: true }).fill('105')
    await p.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
    await p.getByText('Banana').waitFor()
  })
  await step('buddy candidates + request', async () => {
    await p.goto(`${BASE}/buddy`); await p.getByText('Suggested buddies').waitFor()
    await p.getByRole('button', { name: 'Send request' }).first().click(); await p.getByText('Request sent').first().waitFor()
  })
  await step('switch to French', async () => {
    await p.goto(`${BASE}/settings`); await p.getByRole('button', { name: 'Français' }).click()
    await p.getByRole('heading', { name: 'Réglages' }).waitFor()
    await p.goto(`${BASE}/`); await p.getByText('Séance faite aujourd’hui. Bien joué.').waitFor()
    await p.screenshot({ path: './e2e-fr-today.png', fullPage: true })
  })
  await step('logout', async () => {
    await p.goto(`${BASE}/settings`); await p.getByRole('button', { name: 'Se déconnecter' }).click(); await p.waitForURL('**/welcome')
  })
  console.log('page errors:', errors)
  await b.close()
})().catch(() => process.exit(1))
