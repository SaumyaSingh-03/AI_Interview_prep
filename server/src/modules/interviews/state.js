import { HttpError } from '../../middleware/errors.js'

export function ensure(condition) {
  if (!condition) throw new HttpError(409, 'SESSION_CONFLICT', 'Session changed. Reload to continue.')
}

export const average = values => values.length
  ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null

export function scoreSession(session) {
  if (session.status !== 'completed' ||
    session.answers.some(a => !['evaluated', 'skipped'].includes(a.status))) return null
  const scores = session.answers.filter(a => a.status === 'evaluated').map(a => a.feedback.overall)
  return scores.length ? Math.round(scores.reduce((sum, n) => sum + n, 0) / session.count) : null
}

export function finish(session, time, expired = false) {
  ensure(['active', 'paused'].includes(session.status))
  ensure(expired || (session.status === 'active' && session.answers.length === session.count))
  session.status = 'completed'
  session.pendingFollowUp = undefined
  session.completedAt = time
  session.expired = expired
  session.draft = ''
  session.overall = scoreSession(session)
}

export function transition(session, action, time) {
  if (action === 'start') {
    ensure(session.status === 'ready')
    session.startedAt = time
    if (session.minutes) session.deadline = new Date(+time + session.minutes * 60000)
    session.status = 'active'
  } else if (action === 'pause') {
    ensure(session.status === 'active')
    session.status = 'paused'
  } else if (action === 'resume') {
    ensure(session.status === 'paused')
    session.status = 'active'
  } else if (action === 'complete') {
    finish(session, time)
  } else ensure(false)
}

export function recover(session, time) {
  if (['active', 'paused'].includes(session.status) && session.deadline && session.deadline <= time) {
    finish(session, session.deadline, true)
  }
  if (session.status === 'generating' && session.generationLease <= time) {
    session.status = 'failed'
    session.failure = 'INTERRUPTED'
  }
  for (const answer of session.answers) {
    if (answer.status === 'processing' && answer.lease <= time) {
      answer.status = 'failed'
      if (session.pendingFollowUp && session.pendingFollowUp === answer.job) {
        session.pendingFollowUp = undefined
        session.fallbackAt = session.answers.length
      }
    }
  }
}
