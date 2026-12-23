import { resume } from '../users/resume.js'
import { z } from 'zod'

export const categories = ['technical', 'hr', 'behavioral', 'mixed']
export const modes = ['guided', 'mock']
export const levels = ['beginner', 'intermediate', 'advanced']
export const states = ['generating', 'failed', 'ready', 'active', 'paused', 'completed']
const label = max => z.string().trim().min(1).max(max).regex(/^[^\p{Cc}]+$/u)
const topics = z.array(label(50)).min(1).max(5)
  .refine(xs => new Set(xs.map(x => x.toLowerCase())).size === xs.length, 'Use distinct topics.')
export const setup = z.strictObject({
  adaptive: z.boolean().optional(), resume: resume.optional(),
  requestId: z.uuid(), targetRole: label(100), category: z.enum(categories),
  mode: z.enum(modes), difficulty: z.enum(levels), topics,
  count: z.literal([5, 10, 15]), minutes: z.literal([0, 10, 20, 30, 45]),
})
export const practice = z.strictObject({
  requestId: z.uuid(), topic: label(50), difficulty: z.enum(levels),
})
export const id = z.string().regex(/^[a-f\d]{24}$/)
export const empty = z.strictObject({})
export const current = z.strictObject({ questionId: z.uuid() })
export const draft = current.extend({ answer: z.string().max(3000) })
export const submit = current.extend({ answer: z.string().trim().min(1).max(3000) })
export const history = z.strictObject({
  kind: z.enum(['interview', 'practice']).default('interview'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  search: z.string().trim().max(80).default(''),
  status: z.enum(states).optional(), category: z.enum(categories).optional(),
  sort: z.enum(['recent', 'oldest', 'score']).default('recent'),
})
