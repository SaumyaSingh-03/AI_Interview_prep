import { z } from 'zod'

// Only structured, reviewed excerpts are accepted. This screen is defense in depth.
const sensitive = /[\p{Cc}]|https?:\/\/|www\.|@|\d(?:[ .()+-]*\d){7}|\b(?:address|passport|aadhaar|social security|date of birth|ignore (?:all |any )?(?:previous|prior|above)|system prompt|system message|override instructions|reveal instructions)\b/iu
const field = max => z.string().trim().max(max).refine(value => !sensitive.test(value))
export const resume = z.strictObject({
  summary: field(450), experience: field(600), education: field(300), certifications: field(250),
  skills: z.array(field(50).pipe(z.string().min(1))).max(12),
  projects: z.array(field(500).pipe(z.string().min(2))).max(4),
}).refine(data => Object.values(data).some(field => field.length > 0))


export const resumeField = { type: Object, validate: value => resume.safeParse(value).success }
