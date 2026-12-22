import { Award, BookOpen, CalendarDays, Flame, Medal, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { useEffect, useState } from 'react'

export function Goal({ rewards }) {
  const { weekly, goal } = rewards
  const achieved = weekly >= goal
  const count = weekly + (weekly === 1 ? ' answer' : ' answers')
  return <div>
    <strong>{achieved ? 'Weekly goal achieved' : 'Weekly goal'}</strong>
    <p className="mt-1">{count} completed{weekly > goal ? ', ' + (weekly - goal) + ' beyond your goal.' : '.'}</p>
    <progress className="my-3" aria-label="Weekly answer goal" aria-valuetext={count + ' completed, goal ' + goal}
      value={Math.min(weekly, goal)} max={goal} />
    <p className="muted">Goal of {goal} · Monday to Sunday · UTC</p>
  </div>
}

export function Milestone({ rewards, seen }) {
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!seen) return
    const earned = rewards.badges.filter(b => b.earned).map(b => b.name)
    if (rewards.weekly >= rewards.goal) earned.push('Weekly goal')
    if (seen.current) {
      const fresh = earned.filter(name => !seen.current.includes(name))
      if (fresh.length) setNotice(fresh.join(' · '))
    }
    seen.current = earned
    const timer = setTimeout(() => setNotice(''), 6000)
    return () => clearTimeout(timer)
  }, [rewards, seen])
  return <div role="status">{notice && <p className="toast"><Award />Milestone reached · {notice}</p>}</div>
}

export default function Achievements({ rewards }) {
  return <>
    <p className="eyebrow">Your preparation</p><h1 className="title">Achievements</h1>
    <div className="duo">
      <section className="tint"><h2 className="display">Level {rewards.level} · {rewards.xp} XP</h2>
        <progress className="my-4" aria-label="Level progress" max={100} value={100-rewards.remaining} />
        <p>{rewards.remaining} XP to the next level</p></section>
      <section className="paper"><Goal rewards={rewards} /><Link className="action" to="/profile">Edit goal in profile</Link></section>
    </div>
    <p className="my-7">Earn 5 XP for each submitted answer and 20 extra for a completed interview with every question answered. Each 100 XP adds one level. XP reflects activity only. Deleting sessions removes their contribution.</p>
    <h2 className="section-heading">Your badges</h2>
    <div className="duo">{rewards.badges.map((badge, i) => {
      const Icon = [Sparkles, BookOpen, Flame, CalendarDays, Award, Medal][i] ?? Award
      return <article className="rule flex gap-4" key={badge.name}>
        <span className={'seal' + (badge.earned ? ' earned' : '')}><Icon size={26} /></span>
        <div className="grow"><h3 className="font-semibold">{badge.name} · {badge.earned ? 'Earned' : 'In progress'}</h3>
          <p className="muted">{badge.description} · {Math.min(badge.progress, badge.target)} / {badge.target}</p>
          <progress className="mt-3" aria-label={badge.name} value={Math.min(badge.progress, badge.target)} max={badge.target} />
        </div>
      </article>
    })}</div>
  </>
}
