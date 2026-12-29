import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import * as samples from './samples'

type Save = { method: string; path: string; body?: unknown }

// What the app asked the backend to save, in order.
export const saves: Save[] = []

const record = (page: object | undefined) =>
  page ? HttpResponse.json(page) : HttpResponse.json({ detail: 'Not found' }, { status: 404 })

async function save({ request }: { request: Request }) {
  const text = await request.text()
  const path = new URL(request.url).pathname.replace('/api', '')
  saves.push({ method: request.method, path, ...(text && { body: JSON.parse(text) }) })
  return request.method === 'DELETE' ? new HttpResponse(null, { status: 204 }) : HttpResponse.json({ id: 99 })
}

// A backend that always holds the sample data, whatever is saved.
export const server = setupServer(
  http.get('/api/dashboard', () => HttpResponse.json(samples.dashboard)),
  http.get('/api/organizations', () => HttpResponse.json(samples.organizations)),
  http.get('/api/contacts', () => HttpResponse.json(samples.contacts)),
  http.get('/api/deals', () => HttpResponse.json(samples.deals)),
  http.get('/api/organizations/:id', ({ params }) => record(samples.organizationPage(Number(params.id)))),
  http.get('/api/contacts/:id', ({ params }) => record(samples.contactPage(Number(params.id)))),
  http.get('/api/deals/:id', ({ params }) => record(samples.dealPage(Number(params.id)))),
  http.get('/api/:kind/:id/timeline', () => HttpResponse.json(samples.timeline)),
  http.post('/api/*', save),
  http.patch('/api/*', save),
  http.delete('/api/*', save),
)

type Method = 'get' | 'post' | 'patch' | 'delete'

export function replyWith(method: Method, path: string, body: object) {
  server.use(http[method](`/api${path}`, () => HttpResponse.json(body)))
}

export function failWith(method: Method, path: string, status = 500) {
  server.use(http[method](`/api${path}`, () => HttpResponse.json({ detail: 'It failed' }, { status })))
}
