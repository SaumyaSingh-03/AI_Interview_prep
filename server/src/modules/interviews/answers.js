import { randomUUID } from 'node:crypto'
import { AIError } from '../ai/errors.js'
import { sameProvider } from './generation.js'
import { change } from './storage.js'
import { ensure, scoreSession, finish } from './state.js'

function current(session, questionId) {
  ensure(session.status === 'active' && session.questions[session.answers.length]?.id === questionId)
}

export function saveDraft(owner, id, input) {
  return change(owner, id, doc => {
    current(doc, input.questionId)
    doc.draft = input.answer
  })
}

export async function record(owner, id, input, operation, ai, config) {
  const job = randomUUID()
  const doc = await change(owner, id, (session, time) => {
    const answer = session.answers.find(a => a.questionId === input.questionId)
    const claim = { job, failure: undefined, status: 'processing', lease: new Date(+time + 210000) }
    if (operation === 'retry') {
      sameProvider(session, config)
      ensure(answer?.status === 'failed')
      Object.assign(answer, claim)
      return
    }
    current(session, input.questionId)
    const skip = operation === 'skip'
    if (!skip) sameProvider(session, config)
    session.answers.push({
      questionId: input.questionId, submittedAt: time,
      ...(skip ? { status: 'skipped' } : { ...claim, text: input.answer }),
    })
    session.draft = ''
    if (session.kind === 'practice') finish(session, time)
  })
  if (operation === 'skip') return doc

  // The answer and exclusive evaluation claim are already durable here.
  const question = doc.questions.find(q => q.id === input.questionId)
  const saved = doc.answers.find(a => a.job === job)
  let feedback, failure
  try {
    feedback = await ai.evaluateAnswer({ question: question.toObject(), answer: saved.text })
  } catch (error) {
    if (!(error instanceof AIError)) throw error
    failure = error.code
  }
  return change(owner, id, session => {
    const answer = session.answers.find(a => a.job === job)
    if (!answer || answer.status !== 'processing') return
    answer.status = feedback ? 'evaluated' : 'failed'
    answer.feedback = feedback
    answer.failure = failure
    answer.lease = undefined
    session.overall = scoreSession(session)
  })
}
