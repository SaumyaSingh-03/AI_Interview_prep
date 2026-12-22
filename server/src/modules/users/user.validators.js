import { z } from 'zod'

export const fullName = z.string().trim().min(2).max(80)
  .regex(/^[\p{L}\p{M}][\p{L}\p{M} .’'-]*$/u)
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email())
export const levels = ['student', 'entry', 'mid', 'senior']
export const types = ['technical', 'hr', 'both']
const text = max => z.string().trim().min(1).max(max).regex(/^[^\p{Cc}]+$/u)
const preferences = {
  preferredTopics: z.array(text(50)).max(5)
    .refine(items => new Set(items.map(s => s.toLowerCase())).size === items.length,
      'Remove duplicate topics.').optional(),
  targetRole: text(100),
  experienceLevel: z.enum(levels),
  technicalSkills: z.array(text(50)).min(1).max(20)
    .refine(items => new Set(items.map(s => s.toLowerCase())).size === items.length,
      'Remove duplicate skills.'),
  interviewType: z.enum(types),
  preparationGoals: text(500),
}

export const onboarding = z.strictObject(preferences)
export const profile = z.strictObject({ fullName, weeklyGoal: z.number().int().min(1).max(100), ...preferences }).partial()
  .refine(body => Object.keys(body).length > 0, 'Include at least one profile field.')
