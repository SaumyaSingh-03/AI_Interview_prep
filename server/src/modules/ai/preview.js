import { AIError } from './errors.js'

// Short-lived answer keys only. No account details, submitted answers or feedback.
export function previewStore(now = Date.now) {
  const entries = new Map()
  return {
    save(owner, questions) {
      const expires = now() + 15 * 60 * 1000
      for (const [key, value] of entries) {
        if (value.expires <= now()) entries.delete(key)
      }
      return questions.map(question => {
        if (entries.size >= 500) entries.delete(entries.keys().next().value)
        entries.set(question.id, { owner, question, expires })
        const { id, text, topic, category, difficulty } = question
        return { id, text, topic, category, difficulty }
      })
    },
    get(owner, id) {
      const entry = entries.get(id)
      if (!entry || entry.owner !== owner || entry.expires <= now()) throw new AIError('EXPIRED')
      return entry.question
    },
  }
}
