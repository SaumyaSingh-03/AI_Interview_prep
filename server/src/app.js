import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { databaseReady } from './config/database.js'
import { handleError, HttpError } from './middleware/errors.js'
import { healthRouter } from './modules/health/health.routes.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { aiRoutes } from './modules/ai/ai.routes.js'
import { avatarRouter } from './modules/users/avatar.js'
import { userRouter } from './modules/users/user.routes.js'

import { createAI } from './modules/ai/service.js'
import { aiConfig } from './modules/ai/config.js'
import { analyticsRouter } from './modules/analytics/analytics.routes.js'
import { interviewRoutes } from './modules/interviews/interview.routes.js'

export function createApp(config, ai = createAI(config?.ai ?? aiConfig({}))) {
  const api = express()
  api.locals.config = config
  api.disable('x-powered-by')
  if (config?.proxyHops === 1) api.set('trust proxy', 1)
  api.use(helmet(config?.serveClient && !config.cookie.secure ? {
    strictTransportSecurity: false,
    contentSecurityPolicy: { directives: {
      'upgrade-insecure-requests': null,
    } },
  } : {}))
  api.use(cors({
    origin: config?.origin ?? false, credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'X-Rehearsal'],
  }))
  api.use('/api/v1/health', healthRouter)
  if (config?.serveClient) {
    const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url))
    if (!existsSync(dist + 'index.html')) throw Error('Run npm run build before serving the client.')
    const files = express.static(dist, { index: false, redirect: false })
    api.use((req, res, next) => {
      if (/^\/api(?:\/|$)/i.test(req.path)) return next()
      files(req, res, next)
    })
    api.get(/^\/(?!api(?:\/|$)|assets(?:\/|$))[^.]*$/i, (req, res, next) => {
      if (!req.accepts('html')) return next()
      res.sendFile(dist + 'index.html')
    })
  }
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  api.get('/api/v1/ready', (_req, res) => {
    if (!databaseReady()) throw unavailable()
    res.json({ status: 'ready' })
  })

  const security = [secureRequest(config), express.json({ limit: '16kb' }), cookieParser()]
  api.use('/api/v1/auth', security, authRoutes())
  api.use('/api/v1/users/avatar', secureRequest(config), cookieParser(), avatarRouter)
  api.use('/api/v1/users', security, userRouter)
  api.use('/api/v1/ai', security, aiRoutes(config?.ai, ai))
  api.use('/api/v1/analytics', security, analyticsRouter)
  api.use('/api/v1/interviews', security, interviewRoutes(ai, config?.ai))
  api.use((_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } })
  })
  api.use(handleError)
  return api
}

function unavailable() {
  return new HttpError(503, 'UNAVAILABLE', 'Database temporarily unavailable.')
}

function secureRequest(config) {
  return (req, _res, next) => {
    if (!['GET', 'HEAD'].includes(req.method)) {
      if (!config || req.get('Origin') !== config.origin || req.get('X-Rehearsal') !== '1') {
        throw new HttpError(403, 'CSRF', 'Refresh the page and try again.')
      }
      if (!req.is('application/json')) {
        throw new HttpError(415, 'JSON_REQUIRED', 'Send a JSON request.')
      }
    }
    if (!config || !databaseReady()) throw unavailable()
    next()
  }
}

// Importing the app for liveness tests never reads secrets or opens a database.
export const app = createApp()
