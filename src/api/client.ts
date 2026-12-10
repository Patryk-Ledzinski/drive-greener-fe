export class ApiError extends Error {
  constructor(public readonly status: number | null, public readonly detail?: string) {
    super(status === null ? 'Network request failed' : `HTTP ${status}`)
  }
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, { ...options, credentials: 'include' }).catch(() => {
    throw new ApiError(null)
  })
  if (!response.ok) {
    const problem: unknown = await response.json().catch(() => null)
    const detail = problem && typeof problem === 'object' && 'detail' in problem &&
      typeof problem.detail === 'string' ? problem.detail : undefined
    throw new ApiError(response.status, detail)
  }
  if (response.status === 204) return undefined as T
  return response.json().catch(() => { throw new ApiError(response.status) })
}
