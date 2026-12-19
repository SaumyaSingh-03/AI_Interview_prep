const origin = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '')

export async function getJson(path, signal) {
  const response = await fetch(origin + '/api/v1' + path, {
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error('API request failed with status ' + response.status)
  return response.json()
}
