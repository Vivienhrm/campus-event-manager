const apiBase = import.meta.env.VITE_API_BASE_URL || '/api'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, options)

  if (response.status === 204) {
  return undefined as T
}

  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new ApiError(
      response.status,
      "L’API n’a pas renvoyé de JSON. Vérifie l’adresse du backend."
    )
  }

  const data = await response.json()

  if (!response.ok) {
    const detail = Array.isArray(data.message)
      ? data.message.join(' · ')
      : data.message

    throw new ApiError(
      response.status,
      detail || `Erreur HTTP ${response.status}`
    )
  }

  return data as T
}

export function postJson(body: object): RequestInit {
  return {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  }
}