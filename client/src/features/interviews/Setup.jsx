import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Field } from '../../shared/Form.jsx'
import { categories, difficulties, Options, Pending, Provider, splitList, Suggestions, useResource } from './common.jsx'

export default function Setup({ session, practice = false }) {
  const { user, authenticatedRequest } = session
  const location = useLocation()
  const query = new URLSearchParams(location.search)
  const previous = location.state?.owner === user.id ? location.state?.settings : undefined
  const navigate = useNavigate()
  const [plan, setPlan] = useState(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const resource = useResource(session, '/ai/mode')
  const defaults = user.preferredTopics?.length ? user.preferredTopics : user.technicalSkills.slice(0, 5)
  if (!user.onboardingComplete) return <Link className="primary" to="/onboarding">Complete your preferences</Link>
  if (!resource.data) return <Pending resource={resource} />
  function review(event) {
    event.preventDefault()
    setError('')
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget))
      const common = { requestId: crypto.randomUUID(), difficulty: values.difficulty }
      if (practice) {
        if (!values.topic.trim()) throw Error('Enter a topic.')
        setPlan({ ...common, topic: values.topic.trim() })
      } else {
        if (!values.targetRole.trim()) throw Error('Enter a role.')
        setPlan({ ...common, targetRole: values.targetRole.trim(), topics: splitList(values.topics, 5),
          count: Number(values.count), minutes: Number(values.minutes), mode: values.mode, category: values.category })
      }
    } catch (err) { setError(err.message) }
  }
  async function create() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const result = await authenticatedRequest('/interviews' + (practice ? '/practice' : ''), { method: 'POST', body: plan })
      if (result) navigate('/interviews/' + result.session.id, { replace: true })
    } catch (err) { setError(err.message) } finally { setPending(false) }
  }
  return <div className="split">
    <section>
      <p className="eyebrow">{practice ? 'One question' : 'Interview setup'}</p>
      <h1 className="title">{practice ? 'Topic practice' : 'New interview'}</h1>
      <Provider mode={resource.data.mode} />
      <p className="muted mt-4">Your role, skills, goals and answers may be processed by the selected model.
        Saved sessions include answers and feedback. Keep private information out.</p>
      <p className="muted mt-3">Mock AI uses scripted feedback. Mock interview mode delays feedback until completion.</p>
      {practice && <Link className="action" to="/history?kind=practice">Practice history</Link>}
    </section>
    <section className="paper">
      <form hidden={!!plan} onSubmit={review}>
        <Suggestions />
        <div className="grid gap-5 sm:grid-cols-2">
          {practice ? <Field label="Topic" name="topic" list="topics" maxLength={50}
            defaultValue={query.get('topic')?.slice(0, 50) || defaults[0]} /> : <>
            <Field label="Target role" name="targetRole" list="roles" maxLength={100} defaultValue={previous?.targetRole ?? user.targetRole} />
            <Field label="Category"><select name="category" defaultValue={previous?.category ??
              (user.interviewType === 'both' ? 'mixed' : user.interviewType)}><Options items={categories} /></select></Field>
            <Field label="Interview mode"><select name="mode" defaultValue={previous?.mode}>
              <option value="guided">Guided practice</option><option value="mock">Mock interview</option>
            </select></Field>
            <Field label="Questions"><select name="count" defaultValue={previous?.count}><Options items={[5, 10, 15]} /></select></Field>
            <Field label="Time limit"><select name="minutes" defaultValue={previous?.minutes}>
              <option value="0">Untimed</option>{[10, 20, 30, 45].map(n => <option key={n} value={n}>{n} minutes</option>)}
            </select></Field>
          </>}
          <Field label="Difficulty"><select name="difficulty" defaultValue={previous?.difficulty ?? query.get('difficulty') ?? 'beginner'}>
            <Options items={difficulties} /></select></Field>
          {!practice && <div className="sm:col-span-2"><Field label="Topics" name="topics" list="topics"
            defaultValue={(previous?.topics ?? defaults).join(', ')} hint="Choose one or enter up to five, separated by commas." /></div>}
        </div>
        <button className="primary mt-7">Review setup</button>
      </form>
      {plan && <div>
        <h2 className="section-heading">Review setup</h2>
        <p>{plan.targetRole ?? user.targetRole} · {plan.difficulty}</p>
        <p className="my-3">{practice ? plan.topic + ' · 1 guided question' :
          plan.category + ' · ' + plan.mode + ' · ' + plan.count + ' questions'}</p>
        <p>{plan.topics?.join(', ')}</p>
        <p className="muted my-4">{plan.minutes ? plan.minutes + ' minutes. The timer continues while paused or away.' : 'Untimed. Save and resume at any time.'}</p>
        <p className="muted mb-5">Questions are saved before you start. Generation runs in batches of up to five.
          Skips and unanswered questions earn no credit. A score requires at least one evaluated answer.</p>
        <div className="actions">
          <button className="action" disabled={pending} onClick={() => { setPlan(null); setError('') }}>Edit</button>
          <button className="primary" disabled={pending} onClick={create}>{pending ? 'Preparing questions…' : 'Generate questions'}</button>
        </div>
      </div>}
      {error && <p className="mt-4 text-rust" role="alert">{error}</p>}
    </section>
  </div>
}
