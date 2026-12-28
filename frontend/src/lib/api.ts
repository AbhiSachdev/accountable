export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

async function request<T>(method: string, path: string, body?: object): Promise<T> {
  const reply = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!reply.ok) {
    const detail = await reply.json().then(
      (data) => data.detail,
      () => reply.statusText,
    )
    throw new ApiError(reply.status, detail)
  }
  return reply.status === 204 ? (undefined as T) : reply.json()
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: object) => request<T>('POST', path, body),
  patch: <T>(path: string, body: object) => request<T>('PATCH', path, body),
  delete: (path: string) => request<void>('DELETE', path),
}
