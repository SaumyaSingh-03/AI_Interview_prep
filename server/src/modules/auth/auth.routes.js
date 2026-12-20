import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { requireSession } from '../../middleware/session.js'
import * as controller from './auth.controller.js'

export function authRoutes() {
  const router = Router()
  const throttle = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: { code: 'RATE_LIMIT', message: 'Too many attempts. Try again in 15 minutes.' } },
  })
  router.post('/register', throttle, controller.signup)
  router.post('/login', throttle, controller.signin)
  router.get('/me', requireSession, controller.me)
  router.patch('/password', throttle, requireSession, controller.password)
  router.post('/logout', requireSession, controller.logout)
  return router
}
