import { normalize } from './generation.js'
import { AIError } from '../ai/errors.js'

export function canAdapt(session) {
  const i = session.answers.length
  return session.adaptive && i % 2 === 1 && i < session.count &&
    session.questions[i - 1].category === session.questions[i].category
}

export async function propose(session, answer, ai) {
  const i = session.answers.length
  const question = session.questions[i - 1]
  const previous = session.questions.map(q => q.text)
  try {
    const [candidate] = await ai.generateQuestions({
      targetRole: session.targetRole, experienceLevel: session.experienceLevel,
      technicalSkills: session.topics, preparationGoals: 'Explore the last answer',
      difficulty: session.difficulty, category: question.category, count: 1, offset: i - 1,
      topics: session.topics, previous: previous.filter((_, index) => index !== i),
      followUp: { question: question.text, answer: answer.text },
    })
    if (!previous.some(text => normalize(text) === normalize(candidate.text))) return candidate
  } catch (error) {
    if (!(error instanceof AIError)) throw error
  }
  return null
}
