import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Report, { Review } from './Report.jsx'
import { Pending, Provider, useResource } from './common.jsx'

function Countdown({ item, reload }) {
  const [seconds, setSeconds] = useState(null)
  useEffect(() => {
    const end = Date.parse(item.deadline) - Date.parse(item.serverTime) + Date.now()
    function tick() {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setSeconds(left)
      if (!left) reload()
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [item, reload])
  return <span role="timer" className="font-semibold tabular-nums text-rust">{seconds == null ? '…' :
    Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')} remaining</span>
}

function Editor({ item, request, run, busy }) {
  const question = item.current
  const [text, setText] = useState(item.draft)
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState(false)
  const saved = useRef(item.draft)
  const queue = useRef(Promise.resolve())
  const latest = useRef(item.draft)
  const posting = useRef(false)
  const save = useCallback(() => {
    const value = latest.current
    queue.current = queue.current.catch(() => {}).then(async () => {
      if (value === saved.current) return
      const result = await request('/interviews/' + item.id + '/draft', {
        method: 'PATCH', body: { questionId: question.id, answer: value }, keepalive: true,
      })
      if (result?.saved) {
        saved.current = value
        if (value === latest.current) setMessage('Draft saved')
      }
    })
    return queue.current
  }, [item.id, question.id, request])
  useEffect(() => {
    if (busy || text === saved.current) return
    const timer = setTimeout(() => save().catch(() => setMessage('Draft not saved. Check your connection.')), 650)
    return () => clearTimeout(timer)
  }, [text, save, busy])
  useEffect(() => {
    const flush = () => {
      if (!posting.current) save().catch(() => setMessage('Draft not saved.'))
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [save])

  async function act(action) {
    if (posting.current) return
    posting.current = true
    const body = { questionId: question.id }
    if (action === 'submit') body.answer = text
    try {
      if (action === 'pause') await save()
      const accepted = await run(action, action === 'pause' ? {} : body)
      // An accepted submission or skip retires this editor. Don't flush it on unmount.
      if (accepted) saved.current = latest.current
    } catch {
      setMessage('Could not save. Your draft is still here. Try again.')
    } finally { posting.current = false }
  }

  return <>
    <div className="actions muted"><span>{question.topic}</span><span>{question.category}</span><span>{question.difficulty}</span></div>
    <h2 className="my-6 font-serif text-3xl leading-tight sm:text-4xl">{question.text}</h2>
    <label className="grid gap-2 font-semibold">Your answer
      <textarea rows={8} name="answer" maxLength={3000} disabled={busy}
        value={text} onChange={event => {
          latest.current = event.target.value
          setText(event.target.value)
          setMessage('Editing…')
        }} />
    </label>
    <div className="muted actions justify-between py-3"><span role="status">{message}</span><span>{text.length} / 3000</span></div>
    {confirm ? <div className="rule" role="group" aria-label="Confirm skip">
      <p>Skip this question? The draft will be discarded and the question earns no credit.</p>
      <div className="actions"><button className="action" disabled={busy} onClick={() => act('skip')}>Confirm skip</button>
        <button className="action" onClick={() => setConfirm(false)}>Keep writing</button></div>
    </div> : <div className="actions">
      <button className="primary" disabled={busy || !text.trim()} onClick={() => act('submit')}>Submit answer</button>
      <button className="action" disabled={busy} onClick={() => setConfirm(true)}>Skip question</button>
      <button className="secondary" disabled={busy} onClick={() => act('pause')}>Save and exit</button>
    </div>}
  </>
}

export default function Workspace({ session }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const resource = useResource(session, '/interviews/' + id)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [review, setReview] = useState(false)
  if (!resource.data) return <Pending resource={resource} />
  const item = resource.data.session
  async function run(action, body = {}) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const data = await session.authenticatedRequest('/interviews/' + id + '/' + action, { method: 'POST', body })
      if (!data) return
      if (action === 'pause') return navigate('/dashboard')
      if (action === 'submit' && item.mode === 'guided') setReview(true)
      resource.update(data)
      return true
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  const button = (action, name) => <button disabled={busy} className="primary" onClick={() => run(action)}>{name}</button>
  return <article className="mx-auto max-w-3xl">
    <div className="actions justify-between"><Provider mode={item.provider} />
      {item.deadline && item.status !== 'completed' && <Countdown item={item} reload={resource.reload} />}</div>
    <h1 className="mt-4 font-serif text-4xl tracking-tight">{item.title}</h1>
    <p className="muted py-3">{item.targetRole} · {item.mode === 'guided' ? 'Guided practice' : 'Mock interview'} · {item.difficulty}</p>
    {item.status !== 'completed' && <>
      <progress max={item.count} value={item.position} aria-label="Questions finished" />
      <p className="eyebrow mt-4">{item.status === 'active' && item.current && !review
        ? 'Question ' + (item.position + 1) + ' of ' + item.count : item.position + ' of ' + item.count + ' finished'}</p>
    </>}
    {busy && <p role="status" className="mb-4">Saving progress…</p>}
    {error && <div role="alert" className="mb-4 text-rust">{error} <button className="action" onClick={resource.reload}>Reload</button></div>}
    <div className="paper mt-4">
      {item.status === 'generating' && <p>Generation in progress. <button className="action" onClick={resource.reload}>Check progress</button></p>}
      {item.status === 'failed' && <>
        <p className="mb-4" role="alert">{item.failure === 'AI_DAILY_LIMIT' ? 'Daily AI limit reached. Try again tomorrow.' :
          'Generation stopped. Your saved questions are safe.'}</p>
        {button('regenerate', 'Retry generation')}
      </>}
      {['ready', 'paused'].includes(item.status) && <>
        <p className="section-heading">{item.status === 'ready' ? 'Ready when you are.' : 'Welcome back.'}</p>
        <p>{item.mode === 'guided' ? 'Review feedback after each answer.' : 'Feedback stays hidden until completion.'}</p>
        <p className="muted my-5">{item.minutes ? item.minutes + ' minutes. Time continues while paused or away.' : 'Untimed · Save and resume anytime.'}</p>
        {item.status === 'paused' ? button('resume', 'Resume interview') :
          button('start', item.kind === 'practice' ? 'Start practice' : 'Begin interview')}
      </>}
      {item.status === 'active' && (review ? <>
        <Review row={item.review.at(-1)} run={run} busy={busy} reload={resource.reload} />
        <button disabled={busy} className="primary mt-6" onClick={() => setReview(false)}>
          {item.current ? 'Next question' : 'Review completion'}
        </button>
      </> :
        item.current ? <Editor key={item.current.id} item={item} busy={busy} request={session.authenticatedRequest} run={run} /> : <>
          <h2 className="section-heading">Finish this interview?</h2>
          <p className="mb-5">{item.answered} answered · {item.skipped} skipped. Completing locks the record.</p>
          {button('complete', 'Complete interview')}
        </>)}
      {item.status === 'completed' && <Report item={item} run={run} busy={busy} reload={resource.reload} />}
    </div>
    <Link to="/history" className="action mt-4">Interview history</Link>
  </article>
}
