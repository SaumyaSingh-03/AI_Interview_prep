import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { requireSession } from '../../middleware/session.js'
import * as schema from './contracts.js'
import { record, saveDraft } from './answers.js'
import { createSession, retryGeneration } from './generation.js'
import { change, remove } from './storage.js'
import { transition, ensure } from './state.js'
import { details, list } from './views.js'

export function interviewRoutes(ai, config) {
  const router = Router()
  router.use(requireSession)
  const limit = n => rateLimit({
    windowMs: 60000, limit: n, keyGenerator: req => req.identity._id,
    standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: { code: 'BUSY', message: 'Please try again in a minute.' } },
  })
  router.use(limit(180))
  const expensive = limit(40)
  router.param('id', (_req, _res, next, value) => {
    schema.id.parse(value)
    next()
  })
  router.use((req, _res, next) => {
    if (req.path !== '/' || req.method !== 'GET') schema.empty.parse(req.query)
    next()
  })
  router.get('/', async (req, res) => {
    res.json(await list(req.identity._id, schema.history.parse(req.query)))
  })
  for (const [path, contract] of [['/', schema.setup], ['/practice', schema.practice]]) {
    router.post(path, expensive, async (req, res) => {
      const doc = await createSession(req.user, contract.parse(req.body), ai, config)
      res.json({ session: details(doc) })
    })
  }
  router.get('/:id', async (req, res) => {
    res.json({ session: details(await change(req.identity._id, req.params.id)) })
  })
  router.delete('/:id', async (req, res) => {
    schema.empty.parse(req.body)
    await remove(req.identity._id, req.params.id)
    res.json({ deleted: true })
  })
  for (const action of ['start', 'pause', 'resume', 'complete']) {
    router.post('/:id/' + action, async (req, res) => {
      schema.empty.parse(req.body)
      const doc = await change(req.identity._id, req.params.id, (session, time) => {
        if (action === 'complete' && session.status === 'completed') return
        transition(session, action, time)
      })
      res.json({ session: details(doc) })
    })
  }
  router.post('/:id/regenerate', expensive, async (req, res) => {
    schema.empty.parse(req.body)
    const doc = await retryGeneration(req.identity._id, req.params.id, ai, config)
    res.json({ session: details(doc) })
  })
  router.patch('/:id/draft', async (req, res) => {
    const doc = await saveDraft(req.identity._id, req.params.id, schema.draft.parse(req.body))
    res.json({ saved: doc.status === 'active' })
  })
  for (const action of ['submit', 'skip', 'retry']) {
    router.post('/:id/' + action, expensive, async (req, res) => {
      const body = (action === 'submit' ? schema.submit : schema.current).parse(req.body)
      const doc = await record(req.identity._id, req.params.id, body, action, ai, config)
      res.json({ session: details(doc) })
    })
  }
  router.get('/:id/results', async (req, res) => {
    const doc = await change(req.identity._id, req.params.id)
    ensure(doc.status === 'completed')
    res.json({ session: details(doc) })
  })
  return router
}
