import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Report, { Review } from './Report.jsx'
import { Artwork } from '../../shared/Brand.jsx'
import { elapsed, Pending, Provider, useResource } from './common.jsx'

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
  const warn = seconds != null && seconds <= 60
  return <span className={warn ? 'pill alt' : 'pill'}>
    <span role="status">{warn && 'Last minute · '}</span>
    <span role="timer" className="tabular-nums">{seconds == null ? '…' :
    Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')} remaining</span></span>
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
      setMessage('Saving draft…')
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
    if (busy) return
    if (text === saved.current) {
      setMessage('')
      return
    }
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
    <div className="actions"><span className="pill">{question.topic}</span><span className="muted">{question.category} · {question.difficulty}</span></div>
    {item.followUp && <p className="eyebrow mt-3">Follow-up</p>}
    {item.keptPlan && <p role="status" className="muted">Follow-up unavailable. Continuing the original plan.</p>}
    <h2 className="question reveal">{question.text}</h2>
    <label className="grid gap-2 font-semibold">Your answer
      <textarea className="editor" rows={7} name="answer" maxLength={3000} disabled={busy}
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
  const [operation, setOperation] = useState('')
  const [review, setReview] = useState(false)
  const panel = useRef(null)
  const previousPhase = useRef(null)
  const phase = resource.data?.session.status
  const position = resource.data?.session.position
  useEffect(() => {
    // Leave the skip link first in the tab order on initial load.
    const wasLoaded = previousPhase.current != null
    previousPhase.current = phase
    if (wasLoaded && (phase === 'active' || phase === 'completed')) {
      panel.current?.focus({ preventScroll: true })
      panel.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [position, phase, review])
  if (!resource.data) return <Pending resource={resource} />
  const item = resource.data.session
  async function run(action, body = {}) {
    if (busy) return
    setOperation(action)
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
  return <article className={'mx-auto ' + (item.status === 'completed' ? 'max-w-5xl' : 'max-w-3xl')}>
    <div className="actions justify-between"><Provider mode={item.provider} />
      {item.deadline && item.status !== 'completed' && <Countdown item={item} reload={resource.reload} />}</div>
    <h1 className="display mt-4">{item.kind === 'practice' ? item.title : item.targetRole}</h1>
    <p className="muted py-3">{item.kind === 'practice' ? item.targetRole : item.category} · {item.mode === 'guided' ? 'Guided practice' : 'Mock interview'} · {item.difficulty}{item.resumeBased && ' · Resume'}{item.adaptive && ' · Adaptive'}</p>
    {item.status !== 'completed' && <>
      <progress max={item.count} value={item.position} aria-label="Questions finished" />
      <p className="eyebrow mt-4" aria-live="polite">{item.status === 'active' && item.current && !review
        ? 'Question ' + (item.position + 1) + ' of ' + item.count : item.position + ' of ' + item.count + ' finished'}</p>
    </>}
    {busy && <p role="status" className="mb-4">{['submit','retry'].includes(operation) ? 'Evaluating answer…' : 'Saving progress…'}</p>}
    {error && <div role="alert" className="mb-4 text-rust">{error} <button className="action" onClick={resource.reload}>Reload</button></div>}
    <div className="paper mt-4" ref={panel} tabIndex={-1}>
      {item.status === 'generating' && <p>Generation in progress. <button className="action" onClick={resource.reload}>Check progress</button></p>}
      {item.status === 'failed' && <>
        <p className="mb-4" role="alert">{item.failure === 'AI_DAILY_LIMIT' ? 'Daily AI limit reached. Try again tomorrow.' :
          item.failure === 'AI_UNAVAILABLE' ? 'Local AI unavailable. Start the configured model and retry.' :
          item.failure === 'AI_TIMEOUT' ? 'The local model took too long. Try again.' :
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
      {item.status === 'active' && (item.preparing ?
        <p role="status">Answer saved. Preparing your next question… <button className="action" onClick={resource.reload}>Check progress</button></p> :
        review ? <>
        <h2 className="section-heading">Answer review</h2>
        <Review row={item.review.at(-1)} run={run} busy={busy} reload={resource.reload} />
        <button disabled={busy} className="primary mt-6" onClick={() => setReview(false)}>
          {item.current ? 'Next question' : 'Review completion'}
        </button>
      </> :
        item.current ? <Editor key={item.current.id} item={item} busy={busy} request={session.authenticatedRequest} run={run} /> : <>
          <div className="wrap"><Artwork variant="voice" /></div>
          <h2 className="display my-5">That’s a wrap.</h2>
          <p>{elapsed(item)} elapsed · {item.unresolved} awaiting evaluation</p>
          <p className="mb-5">{item.answered} answered · {item.skipped} skipped. Completing locks the record.</p>
          {button('complete', 'Complete interview')}
        </>)}
      {item.status === 'completed' && <Report item={item} run={run} busy={busy} reload={resource.reload} />}
    </div>
    <Link to="/history" className="action mt-4">Interview history</Link>
  </article>
}
