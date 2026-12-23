import { createHash, randomUUID } from 'node:crypto'
import { HttpError } from '../../middleware/errors.js'
import { versions } from '../ai/prompts.js'
import { AIError } from '../ai/errors.js'
import { Session } from './session.model.js'
import { change } from './storage.js'
import { ensure } from './state.js'

const lease = () => new Date(Date.now() + 210000)
export const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

function nextBatch(doc) {
  const done = doc.questions.length
  const technicalCount = Math.ceil(doc.count / 2)
  const mixed = doc.category === 'mixed'
  const first = mixed && done < technicalCount
  const category = mixed ? (first ? 'technical' : 'behavioral') : doc.category
  const offset = doc.kind === 'practice' ? parseInt(doc.requestId.slice(0, 4), 16) % 15 :
    done - (mixed && !first ? technicalCount : 0)
  return {
    targetRole: doc.targetRole, experienceLevel: doc.experienceLevel,
    technicalSkills: doc.skills.slice(0, 5), preparationGoals: doc.preparationGoals,
    ...(doc.resume ? { resume: doc.resume } : {}),
    difficulty: doc.difficulty, category, offset, topics: doc.topics,
    previous: doc.questions.map(q => q.text),
    count: Math.min(5, (first ? technicalCount : doc.count) - done),
  }
}

export function sameProvider(doc, config) {
  if (doc.provider !== config.provider || doc.model !== config.model ||
      doc.rubricVersion !== versions.rubric) {
    throw new HttpError(409, 'PROVIDER_CHANGED', 'Restore the original provider and rubric to continue.')
  }
}

async function generate(doc, ai) {
  const job = doc.generationJob
  while (doc.status === 'generating') {
    let batch
    try {
      batch = await ai.generateQuestions(nextBatch(doc))
      const keys = new Set(doc.questions.map(q => normalize(q.text)))
      for (const q of batch) {
        if (keys.has(normalize(q.text))) throw new AIError('INVALID_OUTPUT')
        keys.add(normalize(q.text))
      }
    } catch (error) {
      if (!(error instanceof AIError)) throw error
      return change(doc.owner, doc.id, current => {
        ensure(current.generationJob === job)
        current.status = 'failed'
        current.failure = error.code
      })
    }
    doc = await change(doc.owner, doc.id, current => {
      ensure(current.status === 'generating' && current.generationJob === job)
      current.questions.push(...batch)
      current.generationLease = lease()
      if (current.questions.length === current.count) {
        current.status = 'ready'
        current.resume = undefined
      }
    })
  }
  return doc
}

export async function createSession(user, input, ai, config) {
  if (!user.onboardingComplete) throw new HttpError(422, 'PROFILE_REQUIRED', 'Save your preferences first.')
  const single = Boolean(input.topic)
  const { resume, ...standard } = input
  const options = single ? {
    targetRole: user.targetRole, category: 'technical', topics: [input.topic],
    mode: 'guided', difficulty: input.difficulty, count: 1, minutes: 0, requestId: input.requestId,
  } : standard
  if (resume) options.resumeDigest = createHash('sha256').update(JSON.stringify(resume)).digest('hex')
  let doc
  try {
    doc = await Session.create({
      ...options, resume, owner: user.id, kind: single ? 'practice' : 'interview',
      title: single ? input.topic + ' practice' : options.targetRole + ' · ' + options.category,
      skills: resume ? options.topics : user.technicalSkills, experienceLevel: user.experienceLevel,
      preparationGoals: resume ? 'Discuss the approved resume evidence' : user.preparationGoals,
      provider: config.provider, model: config.model, promptVersion: versions.questions,
      rubricVersion: versions.rubric, generationLease: lease(), generationJob: randomUUID(),
    })
  } catch (error) {
    if (error.code !== 11000) throw error
    const existing = await Session.findOne({ owner: user.id, requestId: input.requestId })
    ensure(existing && existing.kind === (single ? 'practice' : 'interview') &&
      existing.resumeDigest === options.resumeDigest && !!existing.adaptive === !!options.adaptive &&
      Object.entries(options).every(([key, value]) => JSON.stringify(existing[key]) === JSON.stringify(value)))
    return change(user.id, existing.id)
  }
  return generate(doc, ai)
}

export async function retryGeneration(owner, id, ai, config) {
  const doc = await change(owner, id, current => {
    sameProvider(current, config)
    ensure(current.status === 'failed')
    current.status = 'generating'
    current.failure = undefined
    current.generationLease = lease()
    current.generationJob = randomUUID()
  })
  return generate(doc, ai)
}
