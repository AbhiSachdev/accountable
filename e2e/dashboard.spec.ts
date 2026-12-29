import type { Page, Route } from '@playwright/test'
import { money, moneyShort } from '../frontend/src/lib/format'
import type { Activity, Dashboard } from '../frontend/src/lib/types'
import { expect, test, todayIso, unique } from './fixtures'

const label = (stage: string) => stage[0].toUpperCase() + stage.slice(1)
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const exactly = (text: string) => new RegExp(escape(text))
const tile = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) })

test('the headline figures, months, funnel and follow-ups match /api/dashboard', async ({ page, api }) => {
  const d = await api.get<Dashboard>('/dashboard')
  await page.goto('/')

  await expect(tile(page, 'Expected revenue')).toContainText(money(d.open.expected))
  await expect(tile(page, 'Expected revenue')).toContainText(
    `From ${money(d.open.value)} in ${d.open.count} open deals`,
  )
  await expect(tile(page, 'Revenue won')).toContainText(moneyShort(d.won.value))
  await expect(tile(page, 'Revenue won')).toContainText(`${d.won.count} deals, last 12 months`)
  await expect(tile(page, 'Win rate')).toContainText(`${d.win_rate.rate}%`)
  await expect(tile(page, 'Win rate')).toContainText(`${d.win_rate.won} won, ${d.win_rate.lost} lost`)

  const months = page.getByRole('table', { name: 'Revenue and deals won by month' }).locator('tbody tr')
  await expect(months).toHaveCount(12)
  for (const [i, m] of d.months.entries()) {
    const name = new Date(`${m.month}-01T12:00:00`).toLocaleString('en-US', { month: 'long', year: 'numeric' })
    await expect(months.nth(i).locator('th, td')).toHaveText([name, money(m.revenue), String(m.count)])
  }
  const year = page.getByRole('region', { name: 'The last 12 months' })
  await expect(year).toContainText(`${money(d.won.value)} in total`)
  await expect(year).toContainText(`${d.won.count} in total`)

  const steps = page.getByRole('list', { name: 'Pipeline funnel' }).getByRole('listitem')
  await expect(steps).toHaveText(
    d.funnel.map((s) => new RegExp(`^${label(s.stage)}\\s*${s.count}\\s*${escape(moneyShort(s.value))}$`)),
  )

  await expect(page.getByRole('list', { name: 'Overdue' }).getByRole('listitem')).toHaveText(
    d.follow_ups.overdue.map((a) => exactly(a.description)),
  )
  await expect(page.getByRole('list', { name: 'Next 7 days' }).getByRole('listitem')).toHaveText(
    d.follow_ups.upcoming.map((a) => exactly(a.description)),
  )
  await expect(page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem')).toHaveText(
    d.recent.map((a) => exactly(a.description)),
  )
})

test('each headline figure opens the screen behind it', async ({ page }) => {
  await page.goto('/')
  await tile(page, 'Expected revenue').click()
  await expect(page).toHaveURL('/pipeline')
  await page.goBack()
  await tile(page, 'Revenue won').click()
  await expect(page).toHaveURL('/deals')
  await page.goBack()
  await tile(page, 'Win rate').click()
  await expect(page).toHaveURL('/deals')
})

test('winning a deal raises revenue won by its value and updates the win rate', async ({ page, api }) => {
  const deal = await api.post('/deals', {
    name: unique('Big win'),
    organization_id: 1,
    stage: 'negotiation',
    value: 50000,
    close_date: '2030-01-01',
  })
  const before = await api.get<Dashboard>('/dashboard')
  await page.goto('/')
  await expect(tile(page, 'Revenue won')).toContainText(moneyShort(before.won.value))

  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click()
  await page.getByRole('link', { name: deal.name }).click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit deal' })
  await dialog.getByLabel('Stage').selectOption('Won')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()

  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click()
  const won = before.win_rate.won + 1
  const rate = Math.round((100 * won) / (won + before.win_rate.lost))
  await expect(tile(page, 'Revenue won')).toContainText(moneyShort(before.won.value + 50000))
  await expect(tile(page, 'Revenue won')).toContainText(`${before.won.count + 1} deals, last 12 months`)
  await expect(tile(page, 'Win rate')).toContainText(`${rate}%`)
  await expect(tile(page, 'Win rate')).toContainText(`${won} won, ${before.win_rate.lost} lost`)
})

test('a new follow-up appears, and ticking it on the dashboard removes it', async ({ page, api }) => {
  const contact = await api.post('/contacts', { name: unique('Nina North') })
  const text = unique('Send the signed copy')
  const activity = await api.post('/activities', {
    type: 'email',
    contact_id: contact.id,
    description: text,
    occurred_at: `${todayIso(-1)}T09:00:00`,
    follow_up_date: todayIso(),
  })
  await page.goto('/')

  const item = page.getByRole('list', { name: 'Next 7 days' }).getByRole('listitem').filter({ hasText: text })
  await expect(item).toContainText('Due today')
  await expect(item.getByRole('link', { name: contact.name })).toBeVisible()
  await item.getByRole('checkbox', { name: 'Mark done' }).click()
  await expect(item.getByRole('checkbox')).toBeChecked()
  await expect(item).toHaveCount(0)
  const timeline = await api.get<Activity[]>(`/contacts/${contact.id}/timeline`)
  expect(timeline.find((a) => a.id === activity.id)?.done).toBe(true)
})

test('the line chart, bar chart and funnel are drawn, and hovering shows a month and figure', async ({ page }) => {
  await page.goto('/')
  const year = page.getByRole('region', { name: 'The last 12 months' })
  await expect(year.locator('.recharts-area-curve')).toBeVisible()
  await expect(year.locator('.recharts-bar-rectangle path').first()).toBeVisible()
  await expect(page.getByRole('list', { name: 'Pipeline funnel' }).getByRole('listitem')).toHaveCount(5)

  for (const [chart, figure] of [
    ['revenue', /\$[\d,]+ won/],
    ['deals', /\d+ deals? won/],
  ] as const) {
    const drawn = year.getByTestId(`${chart}-chart`)
    await drawn.scrollIntoViewIfNeeded()
    const box = (await drawn.boundingBox())!
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2)
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2, { steps: 5 })
    const tip = drawn.locator('.recharts-tooltip-wrapper')
    await expect(tip).toContainText(/[A-Z][a-z]+ \d{4}/)
    await expect(tip).toContainText(figure)
  }
})

test('if two ticks are both not saved, each gets a message and both follow-ups stay', async ({
  page,
  api,
  allowConsoleError,
}) => {
  allowConsoleError(/status of 500/)
  const contact = await api.post('/contacts', { name: unique('Ola Twice') })
  const texts = [unique('First tick'), unique('Second tick')]
  for (const description of texts) {
    await api.post('/activities', {
      type: 'note',
      contact_id: contact.id,
      description,
      occurred_at: `${todayIso(-1)}T09:00:00`,
      follow_up_date: todayIso(1),
    })
  }
  const held: Route[] = []
  await page.route('**/api/activities/*', (route) => void held.push(route))
  await page.goto('/')

  const upcoming = page.getByRole('list', { name: 'Next 7 days' })
  for (const text of texts) await upcoming.getByRole('listitem').filter({ hasText: text }).getByRole('checkbox').click()
  await expect.poll(() => held.length).toBe(2)
  for (const route of held) await route.fulfill({ status: 500, json: { detail: 'boom' } })

  await expect(
    page.getByRole('region', { name: /Messages/ }).getByText("Couldn't save the activity. Try again."),
  ).toHaveCount(2)
  for (const text of texts)
    await expect(upcoming.getByRole('listitem').filter({ hasText: text }).getByRole('checkbox')).not.toBeChecked()
})
