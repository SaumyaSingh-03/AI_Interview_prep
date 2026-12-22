import { useState } from 'react'
import { Link } from 'react-router'
import { BookOpen, CalendarCheck, Flame, MessageCircle, ArrowUpRight } from 'lucide-react'
import { practiceUrl, Provider, score } from './common.jsx'

const days = (n, label = '') => n + ' ' + label + (n === 1 ? 'day' : 'days')

export function Ring({ value, caption, unit = '/100' }) {
  return <div className="score-ring">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="44" stroke="var(--line)" />
      {value > 0 && <circle cx="50" cy="50" r="44" pathLength="100" stroke="var(--color-rust)"
        strokeDasharray={value + ' 100'} transform="rotate(-90 50 50)" strokeLinecap="round" />}
    </svg>
    <span><b>{value ?? '—'}</b>{value != null && unit}<small>{caption}</small></span>
  </div>
}

export function Metrics({ data }) {
  return <dl className="metrics">
    {[[BookOpen, 'Interviews completed', data.completed], [MessageCircle, 'Answers submitted', data.attempted],
      [CalendarCheck, 'Practice sessions', data.practice], [Flame, 'Current streak', days(data.current)]].map(([Icon, text, value]) =>
      <div key={text}><dt><Icon size={19} />{text}</dt><dd>{value}</dd></div>)}
  </dl>
}

export function Activity({ data }) {
  const max = Math.max(1, ...data.week.map(d => d.count))
  return <section>
    <h2 className="section-heading">Your activity</h2>
    <p className="muted">{data.week.length === 7
      ? shortDate.format(new Date(data.week[0].day)) + ' – ' + shortDate.format(new Date(data.week[6].day))
      : 'Last 7 days'} · {days(data.weeklyDays, 'active ')} · UTC</p>
    <ol className="week">{data.week.map(d => <li key={d.day}>
      <b>{d.count}</b>
      <svg aria-hidden="true" viewBox="0 0 20 62"><rect width="20" height="62" rx="6" fill="var(--line)" />
        <rect width="20" y={62 - d.count / max * 62} height={d.count / max * 62} rx="5" fill="currentColor" /></svg>
      <time dateTime={d.day} aria-label={d.day}>{new Date(d.day).toLocaleString('en', { weekday: 'short', timeZone: 'UTC' })}</time>
    </li>)}</ol>
  </section>
}

const shortDate = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC' })

export function Trend({ entries }) {
  const [selected, setSelected] = useState(null)
  if (entries.length < 2) return <p className="muted mt-3">Finish two scored interviews in this group to plot a trend.</p>
  const active = selected != null && selected < entries.length ? selected : entries.length - 1
  const x = index => index * 100 / (entries.length - 1)
  const describe = (entry, i) => 'Interview ' + (i + 1) + ' · ' + fullDate.format(new Date(entry.date)) +
    ' UTC · ' + score(entry.score)

  return <figure className="py-4">
    <figcaption className="muted">Last {entries.length} interview scores · in completion order</figcaption>
    <div className="plot">
      <div className="axis" aria-hidden="true"><span>100</span><span>50</span><span>0</span></div>
      <div className="trend-points">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {[0, 50, 100].map(n => <path key={n} d={'M0 ' + n + 'h100'} stroke="var(--line)" vectorEffect="non-scaling-stroke" />)}
          <polyline points={entries.map((v, i) => x(i) + ',' + (100 - v.score)).join(' ')}
            fill="none" stroke="var(--color-rust)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        </svg>
        {entries.map((entry, i) => <button key={i} type="button" aria-label={describe(entry, i)}
          aria-pressed={i === active} onFocus={() => setSelected(i)} onClick={() => setSelected(i)}
          style={{ left: x(i) + '%', top: (100 - entry.score) + '%' }} />)}
      </div>
      <div className="plot-dates">{[entries[0], entries.at(-1)].map((entry, i) =>
        <time key={i} dateTime={entry.date}>#{i ? entries.length : 1} · {shortDate.format(new Date(entry.date))}</time>)}</div>
    </div>
    <p className="muted">{describe(entries[active], active)}</p>
    <details><summary className="muted">Scores by date (UTC)</summary>
      <ol>{entries.map((entry, i) => <li key={i}>{describe(entry, i)}</li>)}</ol>
    </details>
  </figure>
}

export function Performance({ group, full }) {
  return <section className="rule">
    <Provider mode={group.provider} />
    <p className="muted mt-2">{group.provider === 'mock' ? 'Scripted scores only. Activity is real, scores are simulated.' :
      'Coaching estimates · ' + group.rubricVersion}</p>
    <dl className="my-5 grid grid-cols-2 gap-3">
      <div><dt className="muted">Interview average ({group.interviewCount})</dt><dd className="display">{score(group.averageInterview)}</dd></div>
      <div><dt className="muted">Practice average ({group.practiceCount})</dt><dd className="display">{score(group.averagePractice)}</dd></div>
    </dl>
    <Trend entries={group.trend} />
    {full && <>
      <div className="duo mt-5"><p className="tint"><b>Strongest</b><br />{group.strongest.map(t => t.topic).join(', ') || 'No clear signal yet'}</p>
        <p className="warm"><b>Needs review</b><br />{group.weak.map(t => t.topic).join(', ') || 'No clear signal yet'}</p></div>
      <p className="muted my-3">At least three evaluated answers per topic are needed.</p>
      {group.topics.length > 0 && <div className="mt-7">
        <h3 className="section-heading">Topic averages</h3>
        {group.topics.map(t => <div className="mb-4" key={t.topic}>
          <div className="actions justify-between">
            <Link className="action" to={practiceUrl(t.topic)}>{t.topic} <ArrowUpRight size={16} /></Link>
            <span>{t.count} evaluated · {score(t.score)}</span>
          </div>
          <progress aria-label={t.topic} value={t.score} max={100} />
        </div>)}
      </div>}
    </>}
  </section>
}

export function Trends({ data, full = false }) {
  return <section className="paper">
    <div className="actions justify-between"><h2 className="section-heading mb-0">Performance over time</h2>
      {!full && <Link className="action" to="/analytics">All analytics <ArrowUpRight size={16} /></Link>}</div>
    {!data.groups.length ? <p className="muted mt-5">Your progress story starts here. Complete two scored interviews with the same provider and rubric to see a trend.</p> :
      data.groups.map(group => <Performance key={group.provider + group.rubricVersion} group={group} full={full} />)}
  </section>
}

export default function Progress({ data }) {
  return <>
    <p className="eyebrow">Practice journal</p><h1 className="title">Your progress</h1>
    <Metrics data={data} />
    <div className="duo mb-6">
      <div className="tint actions justify-around">
        <Ring value={data.completionRate} unit="%" caption="Completion" />
        <div><p>{data.completed} of {data.started} interviews</p>
          <p>{data.skipped} skipped</p><p>{data.activeDays} active days</p><p>Longest streak · {days(data.longest)}</p></div>
      </div>
      <div className="paper"><Activity data={data} /></div>
    </div>
    <Trends data={data} full />
  </>
}
