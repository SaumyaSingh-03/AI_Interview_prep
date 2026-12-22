// A projection over accepted work. No awards ledger, scores or client-supplied counters.
export function achievements(records, stats, goal = 10, now = Date.now()) {
  const full = records.filter(r => r.kind === 'interview' && r.status === 'completed' &&
    r.answers.length === r.count && r.answers.every(a => a.status !== 'skipped')).length
  const xp = stats.attempted * 5 + full * 20
  const weekday = (new Date(now).getUTCDay() + 6) % 7
  const weekly = stats.week.slice(-weekday - 1).reduce((total, day) => total + day.count, 0)
  const badges = [
    ['First step', 'Submit an answer', stats.attempted, 1],
    ['Full circle', 'Finish an interview without skips', full, 1],
    ['Finding rhythm', 'Practice on consecutive days', stats.longest, 3],
    ['Steady voice', 'Practice on consecutive days', stats.longest, 7],
    ['In the habit', 'Submit answers', stats.attempted, 25],
    ['Well rehearsed', 'Finish interviews without skips', full, 5],
  ].map(([name, description, progress, target]) => ({
    name, description, progress, target, earned: progress >= target,
  }))
  return { badges, xp, level: Math.floor(xp / 100) + 1, remaining: 100 - xp % 100, weekly, goal }
}
