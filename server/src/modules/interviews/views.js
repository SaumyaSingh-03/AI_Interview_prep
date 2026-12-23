import { Session } from './session.model.js'
import { refreshExpired } from './storage.js'
import { average } from './state.js'

export function summary(doc) {
  const { title, kind, status, category, mode, difficulty, minutes, topics, count, targetRole,
    createdAt, updatedAt, startedAt, deadline, completedAt, expired, provider, overall } = doc
  const skipped = doc.answers.filter(a => a.status === 'skipped').length
  return {
    id: String(doc._id), title, kind, status, category, mode, difficulty, minutes, topics, count,
    adaptive: !!doc.adaptive, resumeBased: !!doc.resumeDigest,
    targetRole, createdAt, updatedAt, startedAt, deadline, completedAt, expired, provider,
    overall: status === 'completed' ? overall : null, position: doc.answers.length, skipped,
    answered: doc.answers.length - skipped,
    unresolved: doc.answers.filter(a => ['processing', 'failed'].includes(a.status)).length,
  }
}

function visible({ id, text, category, difficulty, topic }) {
  return { id, text, category, difficulty, topic }
}

export function reportTopics(rows) {
  const groups = new Map()
  for (const { question, feedback } of rows) {
    if (!feedback) continue
    if (!groups.has(question.topic)) groups.set(question.topic, [])
    groups.get(question.topic).push(feedback.overall)
  }
  return Array.from(groups, ([topic, scores]) => ({ topic, count: scores.length, score: average(scores) }))
}

export function details(doc) {
  const view = { ...summary(doc), serverTime: new Date(), failure: doc.failure }
  if (doc.status === 'active') {
    const question = doc.questions[doc.answers.length]
    view.preparing = !!doc.pendingFollowUp
    view.current = question && !view.preparing ? visible(question) : null
    view.followUp = !!question && doc.followUps.includes(question.id)
    view.keptPlan = doc.fallbackAt === doc.answers.length
    view.draft = doc.draft
  }
  if (doc.status === 'completed' || doc.mode === 'guided') {
    const rows = doc.status === 'completed' ? doc.questions : doc.questions.slice(0, doc.answers.length)
    view.review = rows.map((question, index) => {
      const answer = doc.answers[index]
      return {
        question: visible(question), text: answer?.text, status: answer?.status ?? 'unanswered',
        submittedAt: answer?.submittedAt, feedback: answer?.feedback, failure: answer?.failure,
      }
    })
    if (doc.status === 'completed') view.breakdown = reportTopics(view.review)
  }
  return view
}

export async function performanceData(owner) {
  await refreshExpired(owner)
  const records = await Session.find({ owner })
    .select('adaptive resumeDigest kind title category mode status topics targetRole count difficulty minutes provider rubricVersion ' +
      'createdAt updatedAt startedAt completedAt deadline expired overall questions.topic ' +
      'answers.status answers.submittedAt answers.feedback.overall')
    .sort({ updatedAt: -1, _id: -1 }).lean()
  const interviews = records.filter(r => r.kind === 'interview')
  const unfinished = interviews.find(r => r.status !== 'completed')
  return { records, items: interviews.slice(0, 4).map(summary), unfinished: unfinished && summary(unfinished) }
}

export async function list(owner, { kind, page, status, sort, category, search }) {
  await refreshExpired(owner)
  const filter = { owner, kind }
  if (status) filter.status = status
  if (category) filter.category = category
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ title: pattern }, { topics: pattern }]
  }
  const order = sort === 'score' ? { overall: -1 } : { updatedAt: sort === 'recent' ? -1 : 1 }
  const [records, total] = await Promise.all([
    Session.find(filter).select('-resume -questions -draft -answers.text -answers.feedback')
      .sort({ ...order, _id: -1 }).skip((page - 1) * 10).limit(10).lean(),
    Session.countDocuments(filter),
  ])
  return { items: records.map(summary), total, page, pages: Math.ceil(total / 10) }
}
