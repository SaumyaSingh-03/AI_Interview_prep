import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function unauthorized() {
  return new HttpError(401, 'SESSION_INVALID', 'Your session has ended. Please sign in again.')
}

export function handleError(error, _req, res, next) {
  if (res.headersSent) return next(error)
  let failure = error
  if (error instanceof ZodError) {
    const issue = error.issues[0]
    const message = issue.code === 'custom' ? issue.message : 'Check the submitted fields and try again.'
    failure = new HttpError(400, 'INVALID_INPUT', message)
  } else if (error.code === 11000) {
    failure = new HttpError(409, 'EMAIL_TAKEN', 'This email is already registered.')
  } else if (error.type === 'entity.too.large') {
    failure = new HttpError(413, 'TOO_LARGE', 'Request too large.')
  } else if (error.type === 'entity.parse.failed' || error.name === 'ValidationError') {
    failure = new HttpError(400, 'INVALID_INPUT', 'Check the request format.')
  } else if (/^(MongoNetwork|MongoServerSelection|MongooseServerSelection)/.test(error.name)) {
    failure = new HttpError(503, 'UNAVAILABLE', 'Database temporarily unavailable.')
  } else if (!(error instanceof HttpError)) {
    console.error('Unexpected API error')
    failure = new HttpError(500, 'INTERNAL', 'Unable to complete your request.')
  }
  res.status(failure.status).json({ error: { code: failure.code, message: failure.message } })
}
