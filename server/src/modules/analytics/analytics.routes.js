import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { requireSession } from '../../middleware/session.js'
import { empty } from '../interviews/contracts.js'
import { performanceData } from '../interviews/views.js'
import { achievements } from './achievements.js'
import { statistics, recommend } from './statistics.js'

export const analyticsRouter = Router()
analyticsRouter.get('/', requireSession, rateLimit({
  windowMs: 60000, limit: 60, keyGenerator: req => req.identity._id,
  standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: { code: 'BUSY', message: 'Try again in a minute.' } },
}), async (req, res) => {
  empty.parse(req.query)
  const { records, items, unfinished } = await performanceData(req.identity._id)
  const now = Date.now()
  const { coverage, ...stats } = statistics(records, now)
  const rewards = achievements(records, stats, req.user.weeklyGoal, now)
  const recommendations = recommend(req.user, stats.groups, coverage)
  res.json({ ...stats, items, unfinished, recommendations, rewards })
})
