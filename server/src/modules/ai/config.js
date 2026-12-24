import { z } from 'zod'

const number = (min, max, fallback) => z.coerce.number().int().min(min).max(max).default(fallback)
const options = z.object({
  AI_PROVIDER: z.enum(['mock', 'ollama', 'llamacpp']).default('mock'),
  AI_REQUEST_TIMEOUT_MS: number(100, 60000, 10000),
  AI_MAX_RETRIES: number(0, 2, 1),
  AI_MAX_OUTPUT_TOKENS: number(128, 4096, 2048),
  AI_MAX_CONCURRENT_REQUESTS: number(1, 8, 2),
  AI_DAILY_REQUEST_LIMIT: number(1, 1000, 50),
})

export function aiConfig(env) {
  const parsed = options.safeParse(env)
  if (!parsed.success) throw Error('Invalid ' + parsed.error.issues[0].path[0] + '. See docs/AI.md.')
  const settings = parsed.data
  const provider = settings.AI_PROVIDER
  const model = provider === 'mock' ? 'fixture-v1' : env.AI_MODEL?.trim()
  if (!model || !/^[a-zA-Z0-9][\w./:-]{0,99}$/.test(model) || /cloud/i.test(model)) {
    throw Error('Set AI_MODEL to an installed local model. Cloud models are disabled.')
  }
  const baseUrl = env.AI_BASE_URL?.trim() || 'http://127.0.0.1:8080'
  if ((env.AI_BASE_URL?.trim() && provider !== 'llamacpp') ||
      !/^http:\/\/127\.0\.0\.1:[1-9]\d{3,4}$/.test(baseUrl) || Number(baseUrl.split(':').at(-1)) > 65535) {
    throw Error('AI_BASE_URL is only for llama.cpp. Use http://127.0.0.1:8080 or another local port.')
  }
  const apiKey = env.AI_API_KEY?.trim()
  if (provider === 'llamacpp') {
    if (!apiKey || !/^[!-~]{16,256}$/.test(apiKey) || apiKey === model) {
      throw Error('Set AI_API_KEY to a dedicated local llama.cpp token of 16–256 printable characters.')
    }
  } else if (apiKey) {
    throw Error('Remove AI_API_KEY unless AI_PROVIDER is llamacpp.')
  }
  if (provider !== 'mock' && (env.NODE_ENV === 'test' || env.CI)) {
    throw Error('Tests and CI require AI_PROVIDER=mock.')
  }
  return {
    provider, model, apiKey, baseUrl,
    timeout: settings.AI_REQUEST_TIMEOUT_MS,
    retries: settings.AI_MAX_RETRIES,
    outputTokens: settings.AI_MAX_OUTPUT_TOKENS,
    concurrency: settings.AI_MAX_CONCURRENT_REQUESTS,
    dailyLimit: settings.AI_DAILY_REQUEST_LIMIT,
  }
}
