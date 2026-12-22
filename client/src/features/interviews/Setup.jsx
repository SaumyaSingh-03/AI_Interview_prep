import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CodeXml, MessagesSquare, Shuffle, ContactRound, Lightbulb, Timer } from 'lucide-react'
import { Field } from '../../shared/Form.jsx'
import { Choices, Chips } from '../../shared/Choices.jsx'
import { Pending, Provider, splitList, Suggestions, topics, useResource, label } from './common.jsx'

const types = [
  ['technical', 'Technical', 'Concepts & problems', CodeXml], ['hr', 'HR', 'Goals & teamwork', ContactRound],
  ['behavioral', 'Behavioral', 'Stories from experience', MessagesSquare], ['mixed', 'Mixed', 'Technical + behavioral', Shuffle],
]
const modes = [['guided', 'Guided practice', 'Feedback after each answer', Lightbulb],
  ['mock', 'Mock interview', 'Feedback at the end', Timer]]
const levels = [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']]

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
  const [selected, setSelected] = useState(previous?.topics ?? defaults)
  const [topic, setTopic] = useState(query.get('topic')?.slice(0, 50) || defaults[0] || '')
  const [options, setOptions] = useState({
    difficulty: previous?.difficulty ?? (levels.some(([v]) => v === query.get('difficulty')) ? query.get('difficulty') : 'beginner'),
    category: previous?.category ?? (user.interviewType === 'both' ? 'mixed' : user.interviewType),
    count: previous?.count ?? 5, minutes: previous?.minutes ?? 0, mode: previous?.mode ?? 'guided',
  })
  const choice = name => ({ name, value: options[name], onChange: value => setOptions({ ...options, [name]: value }) })
  if (!user.onboardingComplete) return <Link className="primary" to="/onboarding">Complete your preferences</Link>
  if (!resource.data) return <Pending resource={resource} />
  function review(event) {
    event.preventDefault()
    setError('')
    try {
      const values = new FormData(event.currentTarget)
      const requestId = crypto.randomUUID()
      if (practice) {
        if (!topic.trim()) throw Error('Enter a topic.')
        setPlan({ requestId, difficulty: options.difficulty, topic: topic.trim() })
      } else {
        const targetRole = values.get('targetRole').trim()
        if (!targetRole) throw Error('Enter a role.')
        setPlan({ ...options, requestId, targetRole, topics: splitList(values.get('topics'), 5) })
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
  return <div className="split setup">
    <section>
      <p className="eyebrow">{practice ? 'One question' : 'Interview setup'}</p>
      <h1 className="title">{practice ? 'Topic practice' : 'New interview'}</h1>
      <div className="tint grid gap-3">
        <Provider mode={resource.data.mode} />
        <p className="display">{practice ? 'One focused question.' : options.count + ' questions'}</p>
        <p>{label(options.difficulty)} · {practice ? 'Guided' : label(options.category) + ' · ' + label(options.mode)}</p>
        <p>{options.minutes && !practice ? options.minutes + ' minutes. Time runs while away.' : 'Untimed · Save and resume'}</p>
      </div>
      <p className="muted mt-4">Mock AI gives scripted feedback. Mock interview mode delays feedback until completion.</p>
      <p className="muted mt-3">Your role, skills, goals and answers may reach the selected model. Answers and feedback are saved. Leave out private information.</p>
      {practice && <Link className="action" to="/history?kind=practice">Practice history</Link>}
    </section>
    <section className="paper">
      <form hidden={!!plan} onSubmit={review}>
        <Suggestions />
        <div className="grid gap-6">
          {practice ? <>
            <Field label="Topic" name="topic" list="topics" maxLength={50} value={topic} onChange={e => setTopic(e.target.value)} />
            <div className="actions">{[...new Set([...defaults, ...topics])].slice(0, 10).map(t =>
              <button type="button" className="pill suggest" key={t} aria-pressed={topic === t} onClick={() => setTopic(t)}>{t}</button>)}</div>
          </> : <>
            <Field label="Target role" name="targetRole" list="roles" maxLength={100} defaultValue={previous?.targetRole ?? user.targetRole} />
            <Choices title="Category" {...choice('category')} options={types} cards />
            <Choices title="Interview mode" {...choice('mode')} options={modes} cards />
            <Chips name="topics" label="Topics" options={topics} value={selected} onChange={setSelected} />
            <Choices title="Questions" {...choice('count')} options={[5, 10, 15]} />
            <Choices title="Time limit" {...choice('minutes')} options={[[0, 'Untimed'], ...[10,20,30,45].map(n => [n, n + ' min'])]} />
          </>}
          <Choices title="Difficulty" {...choice('difficulty')} options={levels} />
        </div>
        <button className="primary mt-7">Review setup</button>
      </form>
      {plan && <div className="reveal grid gap-4">
        <h2 className="section-heading">Review setup</h2>
        <p>{plan.targetRole ?? user.targetRole} · {plan.difficulty}</p>
        <p>{practice ? plan.topic + ' · 1 guided question' : label(plan.category) + ' · ' + plan.mode + ' · ' + plan.count + ' questions'}</p>
        <p>{plan.topics?.join(', ')}</p>
        <p>{plan.minutes ? plan.minutes + ' minutes. The timer continues while paused or away.' : 'Untimed. Save and resume at any time.'}</p>
        <p className="muted">Questions are saved before you start. Skips and unanswered questions earn no credit. A score needs an evaluated answer.</p>
        <div className="actions">
          <button className="action" disabled={pending} onClick={() => { setPlan(null); setError('') }}>Edit</button>
          <button className="primary" disabled={pending} onClick={create}>{pending ? 'Preparing questions…' : 'Generate questions'}</button>
        </div>
      </div>}
      {error && <p className="mt-4 text-rust" role="alert">{error}</p>}
    </section>
  </div>
}
