import { expect, test } from './fixtures'

const SCREENS = [
  '/',
  '/organizations',
  '/organizations/1',
  '/contacts',
  '/contacts/1',
  '/deals',
  '/deals/1',
  '/pipeline',
]

test('saves screenshots of the dashboard and the pipeline for comparison with the chosen mockup', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'The last 12 months' }).locator('.recharts-area-curve')).toBeVisible()
  await page.screenshot({ path: 'test-results/look/dashboard.png', fullPage: true })

  await page.goto('/pipeline')
  await expect(page.locator('[aria-roledescription="deal card"]').first()).toBeVisible()
  await page.screenshot({ path: 'test-results/look/pipeline.png', fullPage: true })
})

test('the three fonts are loaded', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('list', { name: 'Pipeline funnel' })).toBeVisible()
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family.replace(/"/g, ''))
  })
  expect(new Set(loaded)).toEqual(new Set(['Instrument Sans', 'Instrument Serif', 'JetBrains Mono']))
})

test('no request goes anywhere but this computer', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol.startsWith('http') && !['localhost', '127.0.0.1'].includes(url.hostname))
      outside.push(request.url())
  })
  for (const screen of SCREENS) {
    await page.goto(screen)
    await page.waitForLoadState('networkidle')
  }
  expect(outside).toEqual([])
})
