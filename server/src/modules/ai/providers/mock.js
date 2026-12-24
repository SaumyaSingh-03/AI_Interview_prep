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

const extra = {
  hr: [
    ['Adaptability', 'How do you approach an unfamiliar task?'],
    ['Feedback', 'How do you ask for useful feedback?'],
    ['Priorities', 'How do you decide which work to tackle first?'],
    ['Accountability', 'How do you communicate a mistake?'],
    ['Learning', 'How do you keep your knowledge current?'],
    ['Motivation', 'What kind of work brings out your best?'],
    ['Collaboration', 'What makes a handover successful?'],
    ['Mentoring', 'How would you support someone learning a new skill?'],
    ['Initiative', 'What process would you improve first on joining a team?'],
    ['Quality', 'How do you define success for your work?'],
  ],
  behavioral: [
    ['Feedback', 'Describe a time you gave difficult feedback.'],
    ['Priorities', 'Tell me about balancing two urgent requests.'],
    ['Learning', 'When did you learn a tool under time pressure?'],
    ['Accountability', 'What did you change after missing a goal?'],
    ['Mentoring', 'How did you help someone learn a new concept?'],
    ['Quality', 'Describe a time you prevented a mistake.'],
    ['Initiative', 'When did you identify work nobody had assigned?'],
    ['Adaptability', 'Describe a project where requirements changed late.'],
    ['Judgment', 'Describe a decision made with limited evidence.'],
    ['Planning', 'How did you handle a dependency that was late?'],
  ],
}

const projectQuestions = [
  'How would you describe the architecture and the problem it addresses?',
  'Which technology choices would you consider, and why?',
  'What was your own contribution or learning goal?',
  'What implementation challenge would you investigate first?',
  'How would you reproduce and debug a failure?',
  'If persistence were needed, how would you model the data?',
  'Which edge cases would you test first?',
  'How would you find and measure a bottleneck?',
  'Which engineering tradeoff would you revisit?',
  'What improvement would you prioritize next?',
  'How would you explain the design to a new teammate?',
  'What would change under a tighter resource budget?',
  'How would you protect sensitive inputs?',
  'What is the smallest useful prototype you could build?',
  'How would you check that the solution meets its goals?',
]

function contextual(context, index, prompt, level) {
  if (context.followUp) {
    const fragment = context.followUp.answer.slice(0, 85).trim()
    const probes = ['What does that mean in this context?', 'How would it work in practice?',
      'What assumption might be missing?', 'What if the constraints changed?',
      'How would you test that idea?', 'Which alternative did you consider?', 'What could go wrong?']
    return 'You mentioned “' + fragment + '”. ' + probes[Math.floor((context.offset ?? 0) / 2) % probes.length]
  }
  if (context.resume) {
    const { projects, skills, experience, education, summary, certifications } = context.resume
    const anchors = projects.length ? projects : [...skills, experience, education, summary, certifications].filter(Boolean)
    const anchor = anchors[index % anchors.length].slice(0, 105)
    const ask = context.category === 'technical' ? projectQuestions[index] : prompt
    const subject = '“' + anchor + '”'
    const opening = ['Thinking about ' + subject + ', ', 'Consider ' + subject + '. ',
      'With ' + subject + ' in mind, ', 'Let’s explore ' + subject + '. '][index % 4]
    return opening + (index % 2 ? ask : ask.charAt(0).toLowerCase() + ask.slice(1)) + ' ' + level
  }
  const intro = index === 0 ? 'Imagine joining a team as a ' + context.targetRole + '. ' : ''
  return intro + prompt + ' ' + level
}

function generate(context) {
  const { category, technicalSkills, difficulty, count } = context
  const level = { beginner: 'Use a simple example.', intermediate: 'Explain a trade-off.',
    advanced: 'Address scale, failure modes and trade-offs.' }[difficulty]
  return Array.from({ length: count }, (_, i) => {
    const index = i + (context.offset ?? 0)
    const selected = context.topics ?? technicalSkills
    const skill = selected[index % selected.length]
    const technical = category === 'technical'
    const [topic, prompt] = technical ? [skill, [
      'What problem does ' + skill + ' solve?',
      'How would you test a change involving ' + skill + '?',
      'A feature using ' + skill + ' slows down. How would you diagnose it?',
      'When would you choose an alternative to ' + skill + '?',
      'How would you review a new implementation built with ' + skill + '?',
      'How would you explain ' + skill + ' to a teammate?',
      'How would you measure the impact of adopting ' + skill + '?',
      'What failure modes would you monitor when using ' + skill + '?',
      'How does ' + skill + ' affect maintainability?',
      'How would you migrate an existing project to ' + skill + '?',
      'What trade-offs arise when scaling a system using ' + skill + '?',
      'What edge cases often get missed with ' + skill + '?',
      'What assumptions about ' + skill + ' would you check before release?',
      'How would you compare two approaches to the same task in ' + skill + '?',
      'How would you simplify an overly complex use of ' + skill + '?',
    ][index]] : [...topics[category], ...extra[category] ?? []][index]
    return {
      text: contextual(context, index, prompt, level),
      category, difficulty, topic,
      expectedPoints: technical ? ['Explain the mechanism', 'Give a concrete use case'] :
        ['Describe the context', 'Explain your contribution and outcome'],
      evaluationCriteria: ['Directly address the prompt', 'Support the claim with evidence'],
    }
  })
}

function evaluate({ category, answer }) {
  // Two scripted examples, never a real quality judgment or a word-count reward.
  const partial = !/\b(because|for example|measur\w*|test\w*|result\w*|therefore)\b/i.test(answer) ||
    /not sure|don.t know|uncertain/i.test(answer)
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
      const output = kind === 'questions' || kind === 'followUp' ? { questions: generate(data) } : evaluate(data)
      return { text: JSON.stringify(output) }
    },
  }
}
