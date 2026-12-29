import type { Page, Route } from '@playwright/test'
import type { ContactPage, DealPage } from '../frontend/src/lib/types'
import { chooseMode, expect, row, test, todayIso, unique } from './fixtures'

const money = (n: number) => `$${n.toLocaleString('en-US')}`

function column(page: Page, stage: string) {
  return page.getByRole('region', { name: stage, exact: true })
}

function cards(page: Page, stage: string) {
  return column(page, stage).locator('[aria-roledescription="deal card"]')
}

function card(page: Page, name: string) {
  return page.locator('[aria-roledescription="deal card"]').filter({ hasText: name })
}

async function keyboardMove(page: Page, name: string, keys: string[]) {
  await card(page, name).focus()
  const hint = page.getByText('Picked up. Use the arrow keys')
  await page.keyboard.press('Space')
  await expect(hint).toBeVisible()
  for (const key of keys) {
    await page.keyboard.press(key)
    await page.waitForTimeout(150)
  }
  await page.keyboard.press('Space')
  await expect(hint).toHaveCount(0)
}

async function names(page: Page, stage: string) {
  return cards(page, stage).evaluateAll((els) => els.map((el) => el.getAttribute('data-name')))
}

test('keyboard move from Proposal to Negotiation sets probability to 75%, and the deals table shows both', async ({
  page,
  api,
}) => {
  const deal = await api.post('/deals', {
    name: unique('Keyboard deal'),
    organization_id: 1,
    stage: 'proposal',
    value: 11000,
    close_date: '2030-01-01',
  })
  await page.goto('/pipeline')
  await expect(cards(page, 'Proposal').first()).toContainText(deal.name)

  await keyboardMove(page, deal.name, ['ArrowRight'])
  await expect(page.locator('[id^="DndLiveRegion"]')).toHaveText(`Dropped ${deal.name} in Negotiation.`)
  await expect(cards(page, 'Negotiation').filter({ hasText: deal.name })).toContainText('75%')
  await expect.poll(async () => (await api.get<DealPage>(`/deals/${deal.id}`)).stage).toBe('negotiation')

  await page.goto('/deals')
  await expect(row(page, deal.name)).toContainText('Negotiation')
  await expect(row(page, deal.name)).toContainText('75%')
})

test('moving to Won sets the close date to today and makes the main contact a customer', async ({ page, api }) => {
  const contact = await api.post('/contacts', { name: unique('Wendy Won'), status: 'lead' })
  const deal = await api.post('/deals', {
    name: unique('Won by keys'),
    organization_id: 1,
    contact_id: contact.id,
    stage: 'negotiation',
    value: 9000,
    close_date: '2030-01-01',
  })
  await page.goto('/pipeline')

  await keyboardMove(page, deal.name, ['ArrowRight'])
  await expect(cards(page, 'Won').filter({ hasText: deal.name })).toBeVisible()
  await expect.poll(async () => (await api.get<DealPage>(`/deals/${deal.id}`)).stage).toBe('won')
  expect((await api.get<DealPage>(`/deals/${deal.id}`)).close_date).toBe(todayIso())
  expect((await api.get<ContactPage>(`/contacts/${contact.id}`)).status).toBe('customer')
})

test('moving within a column, and dropping in the middle of another column, both stay after a refresh', async ({
  page,
  api,
}) => {
  const [x, y, z] = [unique('Move X'), unique('Move Y'), unique('Move Z')]
  for (const name of [x, y, z])
    await api.post('/deals', { name, organization_id: 1, stage: 'qualified', value: 1000, close_date: '2030-01-01' })
  await page.goto('/pipeline')
  await expect.poll(async () => (await names(page, 'Qualified')).slice(0, 3)).toEqual([z, y, x])

  await keyboardMove(page, z, ['ArrowDown'])
  await expect.poll(async () => (await names(page, 'Qualified')).slice(0, 3)).toEqual([y, z, x])

  await keyboardMove(page, x, ['ArrowRight', 'ArrowDown'])
  await expect(cards(page, 'Proposal').filter({ hasText: x })).toBeVisible()
  const proposal = await names(page, 'Proposal')
  const index = proposal.indexOf(x)
  expect(index).toBeGreaterThan(0)
  expect(index).toBeLessThan(proposal.length - 1)

  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect.poll(async () => (await names(page, 'Qualified')).slice(0, 2)).toEqual([y, z])
  await expect.poll(async () => names(page, 'Proposal')).toEqual(proposal)
})

test('the board’s and the column’s totals change as soon as the card drops, before the save returns', async ({
  page,
  api,
}) => {
  const deal = await api.post('/deals', {
    name: unique('Totals deal'),
    organization_id: 1,
    stage: 'new',
    value: 50000,
    close_date: '2030-01-01',
  })
  const deals = await api.get<{ stage: string; value: number; probability: number }[]>('/deals')
  const total = (stage: string) => deals.filter((d) => d.stage === stage).reduce((sum, d) => sum + d.value, 0)
  const open = deals.filter((d) => ['new', 'qualified', 'proposal', 'negotiation'].includes(d.stage))
  const expectedOpen = Math.round(open.reduce((sum, d) => sum + d.value * d.probability, 0) / 100)

  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/deals/*/move', async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/pipeline')
  await expect(column(page, 'New').getByTestId('column-total')).toHaveText(money(total('new')))
  await expect(page.getByTestId('open-expected')).toHaveText(money(expectedOpen))

  const saved = page.waitForResponse('**/api/deals/*/move')
  await keyboardMove(page, deal.name, ['ArrowRight'])
  await expect(column(page, 'New').getByTestId('column-total')).toHaveText(money(total('new') - 50000))
  await expect(column(page, 'Qualified').getByTestId('column-total')).toHaveText(money(total('qualified') + 50000))
  await expect(page.getByTestId('open-expected')).toHaveText(money(expectedOpen - 5000 + 12500))
  expect((await api.get<DealPage>(`/deals/${deal.id}`)).stage).toBe('new')

  release()
  await saved
  await expect.poll(async () => (await api.get<DealPage>(`/deals/${deal.id}`)).stage).toBe('qualified')
})

test('if the move isn’t saved, the card goes back and a message says so', async ({ page, api, allowConsoleError }) => {
  allowConsoleError(/status of 500/)
  const deal = await api.post('/deals', {
    name: unique('Unsaved move'),
    organization_id: 1,
    stage: 'new',
    value: 1000,
    close_date: '2030-01-01',
  })
  await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, json: { detail: 'boom' } }))
  await page.goto('/pipeline')
  await keyboardMove(page, deal.name, ['ArrowRight'])
  await expect(page.getByRole('region', { name: /Messages/ }).getByText("The move wasn't saved.")).toBeVisible()
  await expect(cards(page, 'New').filter({ hasText: deal.name })).toBeVisible()
  await expect(cards(page, 'Qualified').filter({ hasText: deal.name })).toHaveCount(0)
})

test('if the app can’t be reached during a move, the card still goes back', async ({
  page,
  api,
  allowConsoleError,
}) => {
  allowConsoleError(/status of 500/)
  const deal = await api.post('/deals', {
    name: unique('Offline move'),
    organization_id: 1,
    stage: 'new',
    value: 1000,
    close_date: '2030-01-01',
  })
  await page.goto('/pipeline')
  await expect(cards(page, 'New').filter({ hasText: deal.name })).toBeVisible()
  await page.route('**/api/**', (route) => route.fulfill({ status: 500, json: { detail: 'boom' } }))
  await keyboardMove(page, deal.name, ['ArrowRight'])
  await expect(page.getByRole('region', { name: /Messages/ }).getByText("The move wasn't saved.")).toBeVisible()
  await expect(cards(page, 'New').filter({ hasText: deal.name })).toBeVisible()
  await expect(cards(page, 'Qualified').filter({ hasText: deal.name })).toHaveCount(0)
})

test('if two moves are both not saved, both cards go back and each gets a message', async ({
  page,
  api,
  allowConsoleError,
}) => {
  allowConsoleError(/status of 500/)
  const first = await api.post('/deals', {
    name: unique('First unsaved'),
    organization_id: 1,
    stage: 'new',
    value: 1000,
    close_date: '2030-01-01',
  })
  const second = await api.post('/deals', {
    name: unique('Second unsaved'),
    organization_id: 1,
    stage: 'new',
    value: 1000,
    close_date: '2030-01-01',
  })
  const held: Route[] = []
  await page.route('**/api/deals/*/move', (route) => void held.push(route))
  await page.goto('/pipeline')
  await keyboardMove(page, first.name, ['ArrowRight'])
  await keyboardMove(page, second.name, ['ArrowRight'])
  await expect.poll(() => held.length).toBe(2)
  for (const route of held) await route.fulfill({ status: 500, json: { detail: 'boom' } })

  await expect(page.getByRole('region', { name: /Messages/ }).getByText("The move wasn't saved.")).toHaveCount(2)
  await expect(cards(page, 'New').filter({ hasText: first.name })).toBeVisible()
  await expect(cards(page, 'New').filter({ hasText: second.name })).toBeVisible()
  await expect(cards(page, 'Qualified').filter({ hasText: /unsaved/ })).toHaveCount(0)
})

test('a move adds "Moved from X to Y" to the deal’s timeline and to recent activity', async ({ page, api }) => {
  const deal = await api.post('/deals', {
    name: unique('Timeline move'),
    organization_id: 1,
    stage: 'qualified',
    value: 1000,
    close_date: '2030-01-01',
  })
  await page.goto('/pipeline')
  await keyboardMove(page, deal.name, ['ArrowRight'])
  await expect.poll(async () => (await api.get<DealPage>(`/deals/${deal.id}`)).stage).toBe('proposal')

  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click()
  const newest = page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem').first()
  await expect(newest).toContainText('Moved from Qualified to Proposal')
  await newest.getByRole('link', { name: deal.name }).click()
  await expect(page.getByRole('region', { name: 'Timeline' }).getByRole('listitem').first()).toContainText(
    'Moved from Qualified to Proposal',
  )
})

test('"Add deal" in a column starts the deal at that stage, at the top', async ({ page }) => {
  const name = unique('Column add')
  await page.goto('/pipeline')
  await column(page, 'Proposal').getByRole('button', { name: 'Add deal' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add deal' })
  await expect(dialog.getByLabel('Stage')).toHaveValue('proposal')
  await expect(dialog.getByLabel('Probability (%)')).toHaveValue('50')
  await dialog.getByLabel('Name').fill(name)
  await dialog.getByLabel('Organization').selectOption({ label: 'Atlas Freight' })
  await dialog.getByLabel('Value ($)').fill('3000')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await expect(cards(page, 'Proposal').first()).toContainText(name)
})

test('late cards show the Late tag', async ({ page, api }) => {
  const today = todayIso()
  const deals = await api.get<{ name: string; stage: string; close_date: string }[]>('/deals')
  const late = deals.filter(
    (d) => ['new', 'qualified', 'proposal', 'negotiation'].includes(d.stage) && d.close_date < today,
  )
  expect(late.length).toBeGreaterThan(0)
  await page.goto('/pipeline')
  for (const deal of late) await expect(card(page, deal.name).getByText('Late', { exact: true })).toBeVisible()
  await expect(page.locator('[aria-roledescription="deal card"]').getByText('Late', { exact: true })).toHaveCount(
    late.length,
  )
})

test('a mouse drag with steps: 20 moves a card', async ({ page, api }) => {
  const deal = await api.post('/deals', {
    name: unique('Mouse deal'),
    organization_id: 1,
    stage: 'new',
    value: 4000,
    close_date: '2030-01-01',
  })
  await page.goto('/pipeline')
  const from = (await card(page, deal.name).boundingBox())!
  const to = (await column(page, 'Qualified').boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, from.y + from.height / 2, { steps: 20 })
  await page.mouse.up()
  await expect(cards(page, 'Qualified').filter({ hasText: deal.name })).toBeVisible()
  await expect.poll(async () => (await api.get<DealPage>(`/deals/${deal.id}`)).stage).toBe('qualified')
})

for (const mode of ['light', 'dark'] as const)
  test(`a card dragged by mouse has a Cerulean outline in ${mode} mode`, async ({ page, api }) => {
    const deal = await api.post('/deals', {
      name: unique('Outlined deal'),
      organization_id: 1,
      stage: 'new',
      value: 4000,
      close_date: '2030-01-01',
    })
    await chooseMode(page, mode)
    await page.goto('/pipeline')
    const from = (await card(page, deal.name).boundingBox())!
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
    await page.mouse.down()
    await page.mouse.move(from.x + from.width, from.y + from.height, { steps: 20 })
    await expect(page.locator('[data-testid="dragged-card"]:hover')).toHaveCSS(
      'box-shadow',
      /^rgb\(17, 138, 178\) 0px 0px 0px 2px/,
    )
  })

test('clicking a card opens the deal’s page', async ({ page, api }) => {
  const deal = await api.post('/deals', {
    name: unique('Click deal'),
    organization_id: 1,
    stage: 'new',
    value: 4000,
    close_date: '2030-01-01',
  })
  await page.goto('/pipeline')
  await card(page, deal.name).click()
  await expect(page).toHaveURL(`/deals/${deal.id}`)
})
