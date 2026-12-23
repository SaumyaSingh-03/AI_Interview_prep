import { Router } from 'express'
import { requireSession } from '../../middleware/session.js'
import { completeOnboarding, editProfile, getProfile } from './user.controller.js'

import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { unauthorized } from '../../middleware/errors.js'
import { User } from './user.model.js'
import { resume } from './resume.js'

export const userRouter = Router()
userRouter.use(requireSession)
userRouter.use('/resume', rateLimit({
  windowMs: 60000, limit: 30, keyGenerator: req => req.identity._id,
  message: { error: { code: 'BUSY', message: 'Try again in a minute.' } },
}), (req, _res, next) => {
  z.strictObject({}).parse(req.query)
  next()
})
userRouter.get('/resume', async (req, res) => {
  const user = await User.findOne(req.identity).select('resume').lean()
  if (!user) throw unauthorized()
  res.json({ resume: user.resume ?? null })
})
userRouter.post('/resume', async (req, res) => {
  const data = resume.parse(req.body)
  const result = await User.updateOne(req.identity, { $set: { resume: data } }, { runValidators: true })
  if (!result.matchedCount) throw unauthorized()
  res.json({ resume: data })
})
userRouter.delete('/resume', async (req, res) => {
  z.strictObject({}).parse(req.body)
  const result = await User.updateOne(req.identity, { $unset: { resume: 1 } })
  if (!result.matchedCount) throw unauthorized()
  res.json({ resume: null })
})
userRouter.get('/profile', getProfile)
userRouter.patch('/profile', editProfile)
userRouter.post('/onboarding', completeOnboarding)
