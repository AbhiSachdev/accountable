import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test'
import type { Ref } from '../frontend/src/lib/types'

export const API = 'http://127.0.0.1:8100/api'

export const SCREENS = [
  '/',
  '/organizations',
  '/organizations/1',
  '/contacts',
  '/contacts/1',
  '/deals',
  '/deals/1',
  '/pipeline',
]

type Fixtures = {
  consoleErrors: { allowed: RegExp[]; errors: string[] }
  allowConsoleError: (pattern: RegExp) => void
  api: Api
}

export class Api {
  constructor(private request: APIRequestContext) {}

  async get<T>(path: string): Promise<T> {
    const reply = await this.request.get(`${API}${path}`)
    expect(reply.ok(), `GET ${path}`).toBeTruthy()
    return reply.json()
  }

  async post<T = Ref>(path: string, body: object): Promise<T> {
    const reply = await this.request.post(`${API}${path}`, { data: body })
    expect(reply.ok(), `POST ${path}: ${await reply.text()}`).toBeTruthy()
    return reply.json()
  }
}

export const test = base.extend<Fixtures>({
  consoleErrors: [
    async ({ page }, use) => {
      const watch = { allowed: [] as RegExp[], errors: [] as string[] }
      page.on('console', (message) => {
        if (message.type() !== 'error') return
        const text = `${message.text()} ${message.location().url}`
        if (!watch.allowed.some((pattern) => pattern.test(text))) watch.errors.push(text)
      })
      page.on('pageerror', (error) => watch.errors.push(error.message))
      await use(watch)
      expect(watch.errors, 'errors in the browser console').toEqual([])
    },
    { auto: true },
  ],
  allowConsoleError: async ({ consoleErrors }, use) => {
    await use((pattern) => consoleErrors.allowed.push(pattern))
  },
  api: async ({ request }, use) => {
    await use(new Api(request))
  },
})

export async function openPage(page: Page, name: string) {
  await page.getByRole('navigation').getByRole('link', { name }).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
}

// For every page opened after this, as if the switch had been left that way.
export function chooseMode(page: Page, mode: 'light' | 'dark') {
  return page.addInitScript((theme) => localStorage.setItem('theme', theme), mode)
}

export function unique(name: string): string {
  return `${name} ${Date.now().toString(36)}`
}

export function todayIso(offset = 0): string {
  const now = new Date()
  now.setDate(now.getDate() + offset)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function row(page: Page, text: string) {
  return page.getByRole('row').filter({ hasText: text })
}

export function bodyRows(page: Page) {
  return page.locator('tbody tr')
}

export { expect }
