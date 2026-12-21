import { average } from '../interviews/state.js'

const day = time => Math.floor(new Date(time).getTime() / 86400000)
const iso = index => new Date(index * 86400000).toISOString().slice(0, 10)

function streaks(counts, today) {
  const days = [...counts.keys()].sort((a, b) => a - b)
  let run = 0, longest = 0, previous
  for (const date of days) {
    run = previous === date - 1 ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = date
  }
  return { current: previous >= today - 1 ? run : 0, longest, activeDays: days.length }
}

function summarizeGroup({ provider, rubricVersion, interviews, practice, topics, trend }) {
  const results = Array.from(topics, ([topic, values]) => ({
    topic, score: average(values), count: values.length,
  })).sort((a, b) => b.score - a.score)
  const enough = results.filter(t => t.count >= 3)
  return {
    provider, rubricVersion,
    averageInterview: average(interviews), interviewCount: interviews.length,
    averagePractice: average(practice), practiceCount: practice.length,
    topics: results,
    strongest: enough.filter(t => t.score >= 75).slice(0, 3),
    weak: enough.filter(t => t.score < 60).reverse().slice(0, 3),
    trend: trend.sort((a, b) => a.date - b.date).slice(-10),
  }
}

export function statistics(records, now = Date.now()) {
  const groups = new Map(), activity = new Map(), coverage = new Map()
  const today = day(now)
  let completed = 0, started = 0, attempted = 0, skipped = 0, practice = 0
  for (const doc of records) {
    const single = doc.kind === 'practice'
    const done = doc.status === 'completed'
    if (done && single) practice++
    if (!single && doc.startedAt) started++
    if (!single && done) completed++
    const key = doc.provider + '/' + doc.rubricVersion
    if (!groups.has(key)) groups.set(key, {
      provider: doc.provider, rubricVersion: doc.rubricVersion,
      interviews: [], practice: [], topics: new Map(), trend: [],
    })
    const group = groups.get(key)
    if (done && Number.isFinite(doc.overall)) {
      if (single) group.practice.push(doc.overall)
      else {
        group.interviews.push(doc.overall)
        group.trend.push({ date: doc.completedAt, score: doc.overall })
      }
    }
    doc.answers.forEach((answer, index) => {
      if (answer.status === 'skipped') {
        skipped++
        return
      }
      attempted++
      const date = day(answer.submittedAt)
      activity.set(date, (activity.get(date) ?? 0) + 1)
      const topic = doc.questions[index].topic
      coverage.set(topic, Math.max(coverage.get(topic) ?? 0, date))
      if (!done || !Number.isFinite(answer.feedback?.overall)) return
      if (!group.topics.has(topic)) group.topics.set(topic, [])
      group.topics.get(topic).push(answer.feedback.overall)
    })
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = today - 6 + i
    return { day: iso(date), count: activity.get(date) ?? 0 }
  })
  return {
    completed, started, practice, attempted, skipped,
    completionRate: started ? Math.round(100 * completed / started) : null,
    week, weeklyDays: week.filter(d => d.count).length, ...streaks(activity, today),
    groups: Array.from(groups.values(), summarizeGroup), coverage,
  }
}

export function recommend(user, groups, coverage) {
  const choices = new Map()
  for (const group of groups) {
    if (group.provider === 'mock') continue
    for (const item of group.weak) {
      choices.set(item.topic, { topic: item.topic, difficulty: 'beginner',
        reason: 'Review the basics after ' + item.count + ' evaluated answers averaging ' + item.score + '/100.' })
    }
  }
  const topics = [...new Set([...(user.preferredTopics ?? []), ...user.technicalSkills])]
  topics.sort((a, b) => (coverage.get(a) ?? 0) - (coverage.get(b) ?? 0))
  for (const topic of topics) {
    if (choices.has(topic)) continue
    const strong = groups.some(g => g.provider !== 'mock' && g.strongest.some(t => t.topic === topic))
    choices.set(topic, { topic, difficulty: strong ? 'advanced' : coverage.has(topic) ? 'intermediate' : 'beginner',
      reason: strong ? 'Try a harder variation after several strong evaluations.' :
        'Profile suggestion for ' + user.targetRole + (coverage.has(topic)
          ? ' · revisit a previously attempted topic.' : ' · no recorded attempts yet.') })
  }
  return [...choices.values()].slice(0, 3)
}
