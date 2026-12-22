import test from 'node:test'
import assert from 'node:assert/strict'
import { statistics, recommend } from '../src/modules/analytics/statistics.js'

import { achievements } from '../src/modules/analytics/achievements.js'

test('Monday resets weekly progress, skips earn no XP and streaks unlock milestones', () => {
  const work = [0, 1, 2, 3].map(days => ({
    ...fixture(days * 10, now - days * 86400000), count: 1,
  }))
  work.push({ ...work[0], answers: [{ status: 'skipped' }] })
  const rewards = achievements(work, statistics(work, now), 7, now)
  assert.equal(rewards.weekly, 1)
  assert.equal(rewards.xp, 100)
  assert.equal(rewards.level, 2)
  assert.equal(rewards.badges.find(b => b.target === 3).earned, true)
  assert.equal(rewards.badges.find(b => b.target === 7).earned, false)
  assert.deepEqual(achievements(work, statistics(work, now), 7, now), rewards)
})

const now = Date.parse('2026-12-21T00:01:00Z')
function fixture(overall, date, provider = 'mock', kind = 'interview') {
  return { overall, kind, startedAt: date, completedAt: date, status: 'completed', provider,
    rubricVersion: 'v1', answers: [{ submittedAt: date, status: 'evaluated', feedback: { overall } }],
    questions: [{ topic: 'Java' }] }
}
test('empty analytics has no invented averages or streak', () => {
  const result = statistics([], now)
  assert.equal(result.completionRate, null)
  assert.equal(result.current, 0)
  assert.deepEqual(result.groups, [])
  assert.equal(result.week.length, 7)
})

test('UTC streaks use distinct days, averages exclude unfinished and separate practice and providers', () => {
  const records = [
    fixture(20, now), fixture(51, now), fixture(40, now - 120000), fixture(60, now - 86460001),
    fixture(90, now, 'ollama'), fixture(70, now, 'mock', 'practice'),
    { ...fixture(null, now), status: 'paused' },
    { ...fixture(null, now), answers: [{ status: 'skipped' }] },
  ]
  const stats = statistics(records, now)
  assert.equal(stats.current, 3)
  assert.equal(stats.longest, 3)
  assert.equal(stats.weeklyDays, 3)
  assert.equal(stats.attempted, 7)
  assert.equal(stats.skipped, 1)
  assert.equal(stats.completionRate, 86)
  assert.equal(stats.groups[0].averageInterview, 43)
  assert.equal(stats.groups[0].averagePractice, 70)
  assert.equal(stats.groups[0].topics[0].count, 5)
  assert.equal(stats.groups[1].averageInterview, 90)
  assert.equal(stats.groups[1].strongest.length, 0)
  assert.equal(statistics(records, now + 172800000).current, 0)
  const user = { technicalSkills: ['SQL', 'Java'], targetRole: 'Developer' }
  assert.equal(recommend(user, stats.groups, stats.coverage)[0].topic, 'SQL')
})

test('only repeated low live scores trigger revision advice', () => {
  const { groups, coverage } = statistics([1, 2, 3].map(() => fixture(40, now, 'ollama')), now)
  const results = recommend({ technicalSkills: [] }, groups, coverage)
  assert.match(results[0].reason, /3 evaluated/)
})
