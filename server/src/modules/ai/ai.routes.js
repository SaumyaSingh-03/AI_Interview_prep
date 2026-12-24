import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { requireSession } from '../../middleware/session.js'
import { HttpError } from '../../middleware/errors.js'
import { resume } from '../users/resume.js'
import { selection, submission } from './contracts.js'
import { aiConfig } from './config.js'
import { AIError } from './errors.js'
import { createAI } from './service.js'
import { previewStore } from './preview.js'
import { versions } from './prompts.js'

export function aiRoutes(config = aiConfig({}), service = createAI(config)) {
  const router = Router()
  const store = previewStore()
  const mode = config.provider
  router.use(requireSession)
  router.use(rateLimit({
    windowMs: 60_000, limit: 12, keyGenerator: req => req.identity._id,
    standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: { code: 'AI_BUSY', message: 'Preview limit reached. Try again later.' } },
  }))

  router.get('/mode', async (_req, res) => res.json({ mode, available: await service.available?.() }))
  router.post('/skills', async (req, res) => {
    const skills = await service.extractSkills(resume.parse(req.body))
    res.json({ mode, skills })
  })
  router.post('/questions', async (req, res) => {
    const options = selection.parse(req.body)
    const { targetRole, experienceLevel, technicalSkills, preparationGoals, onboardingComplete } = req.user
    if (!onboardingComplete) throw new HttpError(422, 'PROFILE_REQUIRED', 'Complete your profile first.')
    const questions = await service.generateQuestions({
      ...options, targetRole, experienceLevel, technicalSkills: technicalSkills.slice(0, 5), preparationGoals,
    })
    res.json({ mode, questions: store.save(req.identity._id, questions) })
  })

  router.post('/evaluate', async (req, res) => {
    const { questionId, answer } = submission.parse(req.body)
    const question = store.get(req.identity._id, questionId)
    const feedback = await service.evaluateAnswer({ question, answer })
    res.json({ mode, feedback, rubricVersion: versions.rubric })
  })

  router.use((error, _req, res, next) => {
    if (!(error instanceof AIError)) return next(error)
    if (error.retryAfter) res.set('Retry-After', String(Math.ceil(error.retryAfter / 1000)))
    next(new HttpError(error.status, error.code, error.message))
  })
  return router
}
