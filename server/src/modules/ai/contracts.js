import { z } from 'zod'
import { AIError } from './errors.js'

const text = max => z.string().trim().min(1).max(max)
const category = z.enum(['technical', 'hr', 'behavioral', 'situational'])
const difficulty = z.enum(['beginner', 'intermediate', 'advanced'])
export const selection = z.strictObject({
  category, difficulty, count: z.number().int().min(1).max(5).default(1),
})
export const settings = selection.extend({
  offset: z.number().int().min(0).max(14).optional(),
  topics: z.array(text(50)).min(1).max(5).optional(),
  previous: z.array(text(600)).max(14).optional(),
  targetRole: text(100),
  experienceLevel: z.enum(['student', 'entry', 'mid', 'senior']),
  technicalSkills: z.array(text(50)).min(1).max(5),
  preparationGoals: text(500),
})
export const submission = z.strictObject({ questionId: z.uuid(), answer: text(3000) })

const points = z.array(text(240)).min(1).max(5)
const question = z.strictObject({
  text: text(600), category, difficulty, topic: text(80),
  expectedPoints: points, evaluationCriteria: points,
})
export const evaluationInput = z.strictObject({
  question: question.extend({ id: z.uuid() }), answer: submission.shape.answer,
})

export function questionContract(context) {
  return z.strictObject({
    questions: z.array(question.extend({
      category: z.literal(context.category), difficulty: z.literal(context.difficulty),
    })).length(context.count),
  })
}

const score = z.number().int().min(0).max(100)
export function feedbackContract(technical) {
  return z.strictObject({
    technicalAccuracy: technical ? score : z.null(),
    relevance: score, clarity: score, completeness: score,
    strengths: z.array(text(240)).max(5), improvements: points,
    suggestedStructure: points, improvedAnswer: text(1200),
  })
}

export function parseOutput(raw, schema) {
  if (typeof raw !== 'string' || !raw.trim() || Buffer.byteLength(raw) > 32768) {
    throw new AIError('INVALID_OUTPUT')
  }
  let value
  try { value = JSON.parse(raw) } catch { throw new AIError('INVALID_OUTPUT') }
  const result = schema.safeParse(value)
  if (!result.success) throw new AIError('INVALID_OUTPUT')
  if (result.data.questions) {
    const unique = new Set()
    for (const { text } of result.data.questions) {
      const key = text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
      if (!key || unique.has(key)) throw new AIError('INVALID_OUTPUT')
      unique.add(key)
    }
  }
  const unsafe = /\b(?:marital status|pregnan\w*|religion|ethnicity|sexual orientation|your age|how old are you|your race|your disability|system prompt|expectedPoints|evaluationCriteria)\b/i
  const fields = result.data.questions ?? [result.data]
  for (const field of fields) {
    if (Object.values(field).flat().some(item => typeof item === 'string' && unsafe.test(item))) {
      throw new AIError('BLOCKED')
    }
  }
  return result.data
}
