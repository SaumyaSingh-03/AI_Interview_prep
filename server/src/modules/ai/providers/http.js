import { AIError } from '../errors.js'

function delay(header) {
  if (!header) return 0
  const ms = /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now()
  return Math.max(0, ms || 0)
}

async function readBody(response) {
  if (!response.body) throw new AIError('INVALID_OUTPUT')
  const chunks = []
  let bytes = 0
  for await (const chunk of response.body) {
    bytes += chunk.length
    if (bytes > 65536) throw new AIError('INVALID_OUTPUT')
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()) }
  catch { throw new AIError('INVALID_OUTPUT') }
}

export async function postJson(transport, url, body, signal, headers = {}) {
  try {
    const response = await transport(url, {
      method: 'POST', redirect: 'error', signal,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      await response.body?.cancel()
      const wait = delay(response.headers.get('Retry-After'))
      if (response.status === 429) throw new AIError('BUSY', wait)
      if ([408, 500, 502, 503, 504].includes(response.status)) throw new AIError('UNAVAILABLE', wait)
      throw new AIError('CONFIG')
    }
    return await readBody(response)
  } catch (error) {
    if (signal.aborted) throw new AIError('TIMEOUT')
    if (error instanceof AIError) throw error
    throw new AIError('UNAVAILABLE')
  }
}
