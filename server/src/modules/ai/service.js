import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { resume } from '../users/resume.js'
import { settings, evaluationInput, parseOutput } from './contracts.js'
import { questionPrompt, evaluationPrompt, skillPrompt, summarize } from './prompts.js'
import { createProvider } from './providers/index.js'
import { AIError } from './errors.js'

async function attempt(provider, prompt, timeout) {
  const controller = new AbortController()
  const { kind, messages, format } = prompt
  let timer
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new AIError('TIMEOUT'))
    }, timeout)
  })
  try {
    return await Promise.race([
      provider.complete({ kind, messages, format }, { signal: controller.signal }), deadline,
    ])
  } finally { clearTimeout(timer) }
}

export function createAI(config, {
  provider = createProvider(config), track = event => console.info('AI usage', event),
  pause = sleep, now = Date.now,
} = {}) {
  let active = 0
  let day, attempts = 0

  async function run(prompt, category) {
    const started = now()
    let retries = 0
    let outcome = 'success'
    const usage = {}
    const admitted = active < config.concurrency
    if (admitted) active++
    try {
      if (!admitted) throw new AIError('BUSY')
      for (;;) {
        const today = Math.floor(now() / 86400000)
        if (today !== day) {
          day = today
          attempts = 0
        }
        if (attempts >= config.dailyLimit) throw new AIError('DAILY_LIMIT')
        attempts++
        try {
          const output = await attempt(provider, prompt, config.timeout)
          for (const key of ['inputTokens', 'outputTokens']) {
            const count = output?.[key]
            if (Number.isSafeInteger(count) && count >= 0) usage[key] = (usage[key] ?? 0) + count
          }
          return parseOutput(output?.text, prompt.schema)
        } catch (error) {
          const failure = error instanceof AIError ? error : new AIError('CONFIG')
          if (!failure.transient || retries >= config.retries ||
              failure.retryAfter > 3000 || attempts >= config.dailyLimit) throw failure
          // One repair attempt at most. Never feed invalid output back into the prompt.
          if (failure.code === 'AI_INVALID_OUTPUT' && retries > 0) throw failure
          const backoff = 200 * 2 ** retries + Math.floor(Math.random() * 150)
          await pause(Math.max(backoff, failure.retryAfter))
          retries++
        }
      }
    } catch (error) {
      outcome = error.code
      throw error
    } finally {
      if (admitted) active--
      const event = {
        provider: config.provider, model: config.model, operation: prompt.kind, category,
        durationMs: now() - started, retries, timestamp: new Date(started).toISOString(), outcome, ...usage,
      }
      // Telemetry receives only allowlisted metadata and cannot block the response.
      Promise.resolve().then(() => track(event)).catch(() => console.warn('AI usage tracking unavailable'))
    }
  }

  return {
    available: provider.available,
    async extractSkills(input) {
      if (config.provider === 'mock') throw new AIError('CONFIG')
      const data = resume.parse(input)
      const output = await run(skillPrompt(data), 'resume')
      const evidence = Object.values(data).flat().join('\n').toLowerCase()
      return output.skills.filter(skill => evidence.includes(skill.toLowerCase()))
    },
    async generateQuestions(input) {
      const data = settings.parse(input)
      const output = await run(questionPrompt(data), data.category)
      return output.questions.map(question => ({ ...question, id: randomUUID() }))
    },
    async evaluateAnswer(input) {
      const data = evaluationInput.parse(input)
      const scores = await run(evaluationPrompt(data), data.question.category)
      return summarize(scores)
    },
  }
}
