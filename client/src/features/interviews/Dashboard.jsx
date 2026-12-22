import { Link } from 'react-router'
import { ArrowRight, Plus } from 'lucide-react'
import { Artwork } from '../../shared/Brand.jsx'
import Progress, { Activity, Metrics, Trends } from './Progress.jsx'
import Achievements, { Goal, Milestone } from './Achievements.jsx'
import { Pending, SessionLink, date, label, practiceUrl, useResource } from './common.jsx'

function Journal({ user, data }) {
  const hour = new Date().getHours()
  const item = data.unfinished
  return <>
    <header className="actions justify-between mb-7">
      <div><p className="eyebrow">{user.targetRole || 'Practice journal'}</p>
        <h1 className="title mb-0">Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, <em>{user.fullName.split(' ')[0]}.</em></h1></div>
      {data.rewards && <Link className="pill" to="/achievements">Level {data.rewards.level} · {data.rewards.xp} XP <ArrowRight size={16} /></Link>}
    </header>
    <div className="journal">
      <section className="tint spotlight">
        <div>{item ? <>
          <p className="eyebrow">Pick up where you left off</p>
          <h2 className="display">{item.targetRole}</h2>
          <p>{label(item.category)} · {label(item.mode)} · {label(item.status)}</p>
          <progress className="mt-4 mb-1" aria-label="Questions finished" max={item.count} value={item.position} />
          <p className="muted mb-2">{item.position} of {item.count} finished</p>
          <SessionLink item={item} prominent />
        </> : <>
          <p className="eyebrow">Your next session</p>
          <h2 className="display">{data.completed ? 'Keep your rhythm.' : 'Find your starting point.'}</h2>
          <p className="mt-3 mb-5">{data.completed ? 'Try a different format or focus on one topic today.' : 'Start with a short guided round and review each answer as you go.'}</p>
          {user.onboardingComplete ? <Link className="primary" to="/new">Start interview <Plus size={18} /></Link> :
            <Link className="primary" to="/onboarding">Set up my practice</Link>}
        </>}</div><Artwork />
      </section>
      <div className="paper"><Activity data={data} /></div>
    </div>
    <Metrics data={data} />
    <div className="journal">
      <div>
        <section className="mb-7">
          <div className="actions justify-between"><h2 className="section-heading mb-0">Recent interviews</h2><Link className="action" to="/history">All history →</Link></div>
          {!data.items.length && <p className="muted rule">Start your first interview to see your work here.</p>}
          {data.items.map(r => <div className="rule actions justify-between" key={r.id}>
            <div><b>{r.targetRole} · {label(r.category)}</b><p className="muted">{date(r.updatedAt)} · {label(r.status)}</p></div>
            <SessionLink item={r} /></div>)}
        </section>
        <Trends data={data} />
      </div>
      <aside>
        <section className="warm mb-6">
          <h2 className="section-heading">Practice next</h2>
          {data.recommendations.map(entry => <Link className="rec" key={entry.topic} to={practiceUrl(entry.topic, entry.difficulty)}>
            <b>{entry.topic} · {entry.difficulty} ↗</b><p className="muted">{entry.reason}</p></Link>)}
          {!data.recommendations.length && <p className="muted">Save your preferences to get personalized suggestions.</p>}
          <Link className="action" to="/practice">Topic practice <ArrowRight size={16} /></Link>
        </section>
        {data.rewards && <div className="paper"><Goal rewards={data.rewards} /></div>}
      </aside>
    </div>
  </>
}

export default function Dashboard({ session, full, badges, seen }) {
  const resource = useResource(session, '/analytics')
  const { data } = resource
  if (!data) return <Pending resource={resource} />
  return <>
    {data.rewards && <Milestone rewards={data.rewards} seen={seen} />}
    {badges ? <Achievements rewards={data.rewards} /> : full ? <Progress data={data} /> : <Journal user={session.user} data={data} />}
  </>
}
