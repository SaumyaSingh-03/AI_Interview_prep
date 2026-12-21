import { Link } from 'react-router'
import Progress from './Progress.jsx'
import { ArrowUpRight } from 'lucide-react'
import { Pending, SessionLink, date, useResource } from './common.jsx'

export default function Dashboard({ session, full }) {
  const { user } = session
  const resource = useResource(session, '/analytics')
  const data = resource.data
  if (full) return <>
    <p className="eyebrow">Practice journal</p>
    <h1 className="title">Your progress</h1>
    {data ? <Progress data={data} full /> : <Pending resource={resource} />}
  </>
  return <>
    <header className="split pb-10">
      <div>
        <p className="eyebrow">Practice journal</p>
        <h1 className="font-serif text-5xl tracking-tight lg:text-7xl">Hello, <em className="text-rust">{user.fullName.split(' ')[0]}.</em></h1>
        <p className="muted mt-3">{user.targetRole || 'Choose your target role to get started.'}</p>
      </div>
      <div className="actions lg:justify-end">
        {user.onboardingComplete ? <>
          <Link className="primary" to="/new">Start interview <ArrowUpRight size={18} /></Link>
          <Link className="secondary" to="/practice">Topic practice</Link>
        </> : <Link className="primary" to="/onboarding">Set up my practice</Link>}
      </div>
    </header>
    {!data ? <Pending resource={resource} /> : <>
      {data.unfinished && <div className="actions justify-between border-t border-ink/20 py-4">
        <span><b>Pick up where you left off</b> · {data.unfinished.title}</span>
        <SessionLink item={data.unfinished} />
      </div>}
      <Progress data={data} />
      <section className="rule">
        <div className="actions justify-between"><h2 className="section-heading">Recent interviews</h2>
          <Link className="action" to="/history">All history</Link></div>
        {!data.items.length && <p>Start your first interview to see your work here.</p>}
        {data.items.slice(0, 4).map(item => <div className="rule actions justify-between" key={item.id}>
          <div><strong>{item.title}</strong><p className="muted">{date(item.updatedAt)} · {item.status}</p></div>
          <SessionLink item={item} />
        </div>)}
      </section>
    </>}
  </>
}
