import { Link } from 'react-router'
import { practiceUrl, Provider, score } from './common.jsx'

const days = (count, label = '') => count + ' ' + label + (count === 1 ? 'day' : 'days')

function Trend({ entries }) {
  if (entries.length < 2) return <p className="muted">Finish two scored interviews in this group to plot a trend.</p>
  const points = entries.map((value, i) => [10 + i * 300 / (entries.length - 1), 110 - value.score])
  return <figure className="py-4">
    <figcaption className="muted">Last {entries.length} interview scores · 0–100</figcaption>
    <svg viewBox="0 0 320 120" aria-hidden="true" className="max-h-52 w-full">
      {[10, 60, 110].map(y => <path key={y} d={'M10 ' + y + 'h300'} stroke="currentColor" opacity=".18" />)}
      <polyline points={points.map(pair => pair.join(',')).join(' ')} fill="none" stroke="var(--color-rust)" strokeWidth="2" />
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill="var(--color-rust)" />)}
    </svg>
    <ol className="actions muted">{entries.map((item, i) =>
      <li key={i}>{item.date.slice(0, 10)} · <b>{item.score}</b></li>)}</ol>
  </figure>
}

function Performance({ group, full }) {
  return <section className="rule">
    <Provider mode={group.provider} />
    <p className="muted">{group.provider === 'mock' ? 'Scripted scores only. Activity is real, scores are simulated.' :
      'Coaching estimates · ' + group.rubricVersion}</p>
    <dl className="my-6 grid grid-cols-2 gap-3">
      <div><dt className="muted">Interview average ({group.interviewCount})</dt>
        <dd className="font-serif text-4xl">{score(group.averageInterview)}</dd></div>
      <div><dt className="muted">Practice average ({group.practiceCount})</dt>
        <dd className="font-serif text-4xl">{score(group.averagePractice)}</dd></div>
    </dl>
    <Trend entries={group.trend} />
    <p><b>Strongest</b> · {group.strongest.map(t => t.topic).join(', ') || 'No clear signal yet'}</p>
    <p><b>Needs review</b> · {group.weak.map(t => t.topic).join(', ') || 'No clear signal yet'}</p>
    <p className="muted">At least three evaluated answers per topic are needed.</p>
    {full && group.topics.length > 0 && <div className="mt-6">
      <h3 className="section-heading">Topic averages</h3>
      {group.topics.map(t => <div key={t.topic}>
        <div className="actions justify-between">
          <Link className="action" to={practiceUrl(t.topic)}>{t.topic}</Link>
          <span>{t.count} evaluated · {score(t.score)}</span>
        </div>
        <progress aria-label={t.topic} value={t.score} max={100} />
      </div>)}
    </div>}
  </section>
}

export default function Progress({ data, full }) {
  const totals = [
    ['Interviews completed', data.completed], ['Answers submitted', data.attempted],
    ['Practice sessions', data.practice], ['Current streak', days(data.current)],
    ...(full ? [['Completion rate', data.completionRate == null ? '—' : data.completionRate + '%'],
      ['Skipped', data.skipped], ['Longest streak', days(data.longest)], ['Active days', data.activeDays]] : []),
  ]
  return <>
    <dl className="rule mb-5 grid grid-cols-2 gap-6 sm:grid-cols-4">
      {totals.map(([name, value]) => <div className="border-l-2 border-sage/50 pl-4" key={name}>
        <dt className="muted">{name}</dt><dd className="mt-2 font-serif text-4xl">{value}</dd>
      </div>)}
    </dl>
    <div className="split">
      <aside className="min-w-0 bg-[#F1E5DB] p-6">
        <h2 className="section-heading">Up next</h2>
        {!data.recommendations.length && <Link className="action" to="/onboarding">Add your skills for suggestions</Link>}
        {data.recommendations.map(entry => <div key={entry.topic} className="border-t border-ink/20 pb-4">
          <Link className="action" to={practiceUrl(entry.topic, entry.difficulty)}>{entry.topic} · {entry.difficulty}</Link>
          <p className="muted">{entry.reason}</p>
        </div>)}
      </aside>
      <div className="min-w-0">
        <div className="actions justify-between">
          <h2 className="section-heading">Your activity</h2>
          {!full && <Link to="/analytics" className="action">All analytics</Link>}
        </div>
        <p className="muted">Answers in the last 7 days · {days(data.weeklyDays, 'active ')} · UTC</p>
        <ol className="my-5 grid grid-cols-7 gap-1 text-center text-xs tabular-nums sm:text-sm">
          {data.week.map(row => <li key={row.day} className={row.count ? 'bg-sage py-4 text-white' : 'border border-ink/20 py-4'}>
            <span className="block">{row.day.slice(5)}</span><strong className="mt-2 block text-lg">{row.count}</strong>
          </li>)}
        </ol>
        {!data.groups.length && <p className="rule">Complete a session to see scores. More practice will reveal trends.</p>}
        {data.groups.map(group => <Performance key={group.provider + group.rubricVersion} group={group} full={full} />)}
      </div>
    </div>
  </>
}
