import { AIError } from '../errors.js'

const topics = {
  hr: [
    ['Introduction', 'How would you introduce yourself and explain why this role interests you?'],
    ['Teamwork', 'How do you help a teammate who is falling behind?'],
    ['Communication', 'How would you explain a delay to a stakeholder?'],
    ['Career goals', 'Which skill would you develop first in this role and why?'],
    ['Leadership', 'How would you build agreement around a difficult decision?'],
  ],
  behavioral: [
    ['Conflict resolution', 'Describe a disagreement and how you resolved it.'],
    ['Leadership', 'Tell me about a time you took ownership of a problem.'],
    ['Teamwork', 'When did you help a team reach a shared goal?'],
    ['Communication', 'When did feedback change your approach?'],
    ['Problem-solving', 'Describe a time you found the cause of an unexpected result.'],
  ],
  situational: [
    ['Problem-solving', 'A deadline moves forward by a week. What would you do first?'],
    ['Teamwork', 'Two teammates propose conflicting plans. How would you decide?'],
    ['Leadership', 'A new teammate is blocked. How would you help?'],
    ['Communication', 'Requirements change mid-project. Who needs an update and why?'],
    ['Conflict resolution', 'A colleague rejects your review. How would you respond?'],
  ],
}

function generate(context) {
  const { targetRole, category, technicalSkills, difficulty, count, experienceLevel } = context
  const level = { beginner: 'Use a simple example.', intermediate: 'Explain a trade-off.',
    advanced: 'Address scale, failure modes and trade-offs.' }[difficulty]
  return Array.from({ length: count }, (_, i) => {
    const skill = technicalSkills[i % technicalSkills.length]
    const technical = category === 'technical'
    const [topic, prompt] = technical ? [skill, [
      'What problem does ' + skill + ' solve?',
      'How would you test a change involving ' + skill + '?',
      'A feature using ' + skill + ' slows down. How would you diagnose it?',
      'When would you choose an alternative to ' + skill + '?',
      'How would you review a new implementation built with ' + skill + '?',
    ][i]] : topics[category][i]
    return {
      text: targetRole + ' (' + experienceLevel + '): ' + prompt + ' ' + level,
      category, difficulty, topic,
      expectedPoints: technical ? ['Explain the mechanism', 'Give a concrete use case'] :
        ['Describe the context', 'Explain your contribution and outcome'],
      evaluationCriteria: ['Directly address the prompt', 'Support the claim with evidence'],
    }
  })
}

function evaluate({ category, answer }) {
  const partial = answer.split(/\s+/).length < 10 || /not sure|don.t know|uncertain/i.test(answer)
  const technical = category === 'technical'
  return {
    technicalAccuracy: technical ? (partial ? 15 : 70) : null,
    relevance: partial ? 20 : 75, clarity: partial ? 30 : 80, completeness: partial ? 15 : 65,
    strengths: partial ? [] : ['The response gives a starting point for discussion.'],
    improvements: [partial ? 'State what you know and what you would verify.' : 'Include a measurable outcome.'],
    suggestedStructure: technical ? ['Problem', 'Approach', 'Verification'] :
      ['Situation', 'Task', 'Action', 'Result'],
    improvedAnswer: technical
      ? 'I would start with a small reproducible case, compare alternatives and test the result against a baseline.'
      : 'I would clarify our shared goal, agree on responsibilities and follow up to check the result.',
  }
}

export function mockProvider(scenario = 'success') {
  return {
    async complete({ kind, messages }, { signal }) {
      if (scenario === 'timeout') {
        return new Promise((_, reject) => signal.addEventListener('abort',
          () => reject(new AIError('TIMEOUT')), { once: true }))
      }
      if (scenario === 'rateLimit') throw new AIError('BUSY', 1000)
      if (scenario === 'failure') throw new AIError('UNAVAILABLE')
      if (scenario === 'invalid') return { text: '{' }
      if (scenario === 'empty') return { text: '' }
      const data = JSON.parse(messages[1].content)
      const output = kind === 'questions' ? { questions: generate(data) } : evaluate(data)
      return { text: JSON.stringify(output) }
    },
  }
}
