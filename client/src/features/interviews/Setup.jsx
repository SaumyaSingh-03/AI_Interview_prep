import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CodeXml, MessagesSquare, Shuffle, ContactRound, Lightbulb, Timer } from 'lucide-react'
import ResumeEditor, { approved } from '../resume/ResumeEditor.jsx'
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
  const [source, setSource] = useState('standard')
  const [resume, setResume] = useState(null)
  const [busy, setBusy] = useState(false)
  const [focus, setFocus] = useState(['Project decisions'])
  const [adaptive, setAdaptive] = useState(false)
  const [consent, setConsent] = useState(false)
  const personal = source === 'resume'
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
        const extra = personal ? { resume: approved(resume) } : {}
        setConsent(false)
        setPlan({ ...options, requestId, targetRole, adaptive, ...extra, topics: splitList(values.get('topics'), 5) })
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
        {resource.data.available === false && <p role="alert">Local AI unavailable. Start the model server.{' '}
          <button type="button" className="action" onClick={resource.reload}>Check again</button></p>}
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
            <Choices title="Question source" name="source" value={source} onChange={setSource}
              options={[['standard', 'Standard'], ['resume', 'My resume']]} />
            {personal && <ResumeEditor value={resume} onChange={setResume} onBusy={setBusy}
              request={authenticatedRequest} local={resource.data.mode !== 'mock'} />}
            <Field label="Target role" name="targetRole" list="roles" maxLength={100} defaultValue={previous?.targetRole ?? user.targetRole} />
            <Choices title="Category" {...choice('category')} options={types} cards />
            <Choices title="Interview mode" {...choice('mode')} options={modes} cards />
            {personal ? <Chips key="focus" name="topics" label="Focus areas" value={focus} onChange={setFocus}
              options={[...new Set([...(resume?.skills ?? []), 'Architecture', 'Testing', 'Tradeoffs', 'Debugging', 'Individual contribution', 'Teamwork'])]} /> :
              <Chips key="topics" name="topics" label="Topics" options={topics} value={selected} onChange={setSelected} />}
            <div>
              <label className="resume-toggle"><input type="checkbox" checked={adaptive}
                onChange={e => setAdaptive(e.target.checked)} />Adaptive follow-ups</label>
              <p className="muted mt-2">Explore your answers in more depth. A follow-up replaces a planned question at the same difficulty. This can take extra time.</p>
            </div>
            <Choices title="Questions" {...choice('count')} options={[5, 10, 15]} />
            <Choices title="Time limit" {...choice('minutes')} options={[[0, 'Untimed'], ...[10,20,30,45].map(n => [n, n + ' min'])]} />
          </>}
          <Choices title="Difficulty" {...choice('difficulty')} options={levels} />
        </div>
        <button className="primary mt-7" disabled={busy}>Review setup</button>
      </form>
      {plan && <div className="reveal grid gap-4">
        <h2 className="section-heading">Review setup</h2>
        <p>{plan.targetRole ?? user.targetRole} · {plan.difficulty}</p>
        <p>{practice ? plan.topic + ' · 1 guided question' : label(plan.category) + ' · ' + plan.mode + ' · ' + plan.count + ' questions'}</p>
        {plan.adaptive && <p className="pill">Adaptive follow-ups</p>}
        {plan.resume && <>
          <h3 className="section-heading">Selected resume details</h3>
          <ul className="list-disc pl-5">{Object.values(plan.resume).flat().filter(Boolean).map((s, i) => <li key={i}>{s}</li>)}</ul>
          <label className="resume-toggle"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
            Use these details and save them for retries until questions are ready. Questions and answers remain in history until I delete the interview.</label>
        </>}
        <p>{plan.topics?.join(', ')}</p>
        <p>{plan.minutes ? plan.minutes + ' minutes. The timer continues while paused or away.' : 'Untimed. Save and resume at any time.'}</p>
        <p className="muted">Questions are saved before you start. Skips and unanswered questions earn no credit. A score needs an evaluated answer.</p>
        <div className="actions">
          <button className="action" disabled={pending} onClick={() => { setPlan(null); setError('') }}>Edit</button>
          <button className="primary" disabled={pending || (!!plan.resume && !consent)} onClick={create}>{pending ? 'Preparing questions…' : 'Generate questions'}</button>
        </div>
      </div>}
      {error && <p className="mt-4 text-rust" role="alert">{error}</p>}
    </section>
  </div>
}
