import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'
import { contacts } from '../test/samples'
import { failWith, saves, server } from '../test/server'
import { api, ApiError } from './api'

describe('api', () => {
  it('gets what the backend holds', async () => {
    expect(await api.get('/contacts')).toEqual(contacts)
  })

  it('sends changes as JSON and gives back the reply', async () => {
    expect(await api.post('/organizations', { name: 'Orchard Labs' })).toEqual({ id: 99 })
    expect(await api.patch('/organizations/1', { industry: 'Retail' })).toEqual({ id: 99 })
    expect(saves).toEqual([
      { method: 'POST', path: '/organizations', body: { name: 'Orchard Labs' } },
      { method: 'PATCH', path: '/organizations/1', body: { industry: 'Retail' } },
    ])
  })

  it('marks what it sends as JSON', async () => {
    server.use(
      http.post('/api/deals', ({ request }) => HttpResponse.json({ sentAs: request.headers.get('Content-Type') })),
    )
    expect(await api.post('/deals', { name: 'Fleet rollout' })).toEqual({ sentAs: 'application/json' })
  })

  it('deletes, with nothing in the reply', async () => {
    expect(await api.delete('/deals/2')).toBeUndefined()
    expect(saves).toEqual([{ method: 'DELETE', path: '/deals/2' }])
  })

  it('fails with the status and the backend’s own message', async () => {
    failWith('delete', '/organizations/1', 409)
    const error = await api.delete('/organizations/1').catch((reason) => reason)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, message: 'It failed' })
  })

  it('falls back to the status text when the reply isn’t JSON', async () => {
    server.use(
      http.get('/api/deals', () => new HttpResponse('<h1>Oops</h1>', { status: 502, statusText: 'Bad Gateway' })),
    )
    await expect(api.get('/deals')).rejects.toMatchObject({ status: 502, message: 'Bad Gateway' })
  })
})
