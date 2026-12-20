import { Router } from 'express'
import { requireSession } from '../../middleware/session.js'
import { completeOnboarding, editProfile, getProfile } from './user.controller.js'

export const userRouter = Router()
userRouter.use(requireSession)
userRouter.get('/profile', getProfile)
userRouter.patch('/profile', editProfile)
userRouter.post('/onboarding', completeOnboarding)
