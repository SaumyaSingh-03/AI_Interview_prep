import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Field } from '../../shared/Form.jsx'

function Feedback({ data, mock }) {
  const metrics = [
    ['Technical accuracy', data.technicalAccuracy], ['Relevance', data.relevance],
    ['Clarity', data.clarity], ['Completeness', data.completeness],
  ]
  return (
    <section className="mt-8 border-t border-ink/25 pt-6">
      <h2 className="font-serif text-3xl">{mock ? 'Mock feedback' : 'Coaching estimate'} · {data.overall}/100</h2>
      <p className="my-3 text-sm">{mock ? 'Sample scores only. This is a scripted example.' :
        'Estimates can be wrong. Check facts independently. This is not a hiring decision.'}</p>
      <dl className="my-5 grid grid-cols-2 gap-3">
        {metrics.map(([name, score]) => (
          <div key={name}><dt className="text-sm">{name}</dt><dd className="font-semibold">{score ?? 'Not applicable'}</dd></div>
        ))}
      </dl>
      {[
        ['Strengths', data.strengths], ['Try next', data.improvements],
        ['Suggested structure', data.suggestedStructure], ['Illustrative answer', [data.improvedAnswer]],
      ].map(([label, items]) => items.length > 0 && (
        <div key={label} className="mt-5">
          <h3 className="font-semibold text-rust">{label}</h3>
          {items.map((item, index) => <p key={index} className="mt-1">{item}</p>)}
        </div>
      ))}
    </section>
  )
}

export default function AIPreview({ session: { user, authenticatedRequest } }) {
  const [mode, setMode] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [question, setQuestion] = useState(null)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    authenticatedRequest('/ai/mode', { signal }).then(result => {
      if (!signal.aborted && result) setMode(result.mode)
    }).catch(err => {
      if (!signal.aborted) setError(err.message)
    })
    return () => controller.abort()
  }, [authenticatedRequest])

  async function send(path, body) {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const result = await authenticatedRequest(path, { method: 'POST', body })
      if (!result) return
      setMode(result.mode)
      if (result.questions) {
        setQuestion(result.questions[0])
        setAnswer('')
      }
      setFeedback(result.feedback ?? null)
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  const mock = mode === 'mock'
  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 content-start gap-10 py-12 md:grid-cols-[2fr_3fr] md:py-20">
      <section className="min-w-0">
        <p className="eyebrow">Practice room</p>
        <h1 className="title">AI preview</h1>
        {mode && <p className="font-semibold text-sage">{mock ? 'Mock mode' : mode === 'llamacpp' ? 'Local model · llama.cpp' : 'Local model · Ollama'}</p>}
        <p className="mt-2 text-sm leading-relaxed">
          {mock ? 'Scripted questions and scores. No language model is running.' :
            mode ? 'Your role, level, first five skills, goals and answer may be processed by the local model.' :
              error ? 'Reload this page to check the provider again.' : 'Checking provider…'}
        </p>
        <p className="mt-3 text-sm">Leave out private details. Questions expire after 15 minutes. Answers are not saved.</p>
        <Link className="mt-5 inline-block text-rust underline underline-offset-4" to="/profile">
          {user.onboardingComplete ? 'Edit preferences' : 'Complete your profile to begin'}
        </Link>
      </section>
      <section className="min-w-0 [overflow-wrap:anywhere]">
        {mode && user.onboardingComplete && (
          <form className="account-form" onSubmit={event => {
            event.preventDefault()
            send('/ai/questions', Object.fromEntries(new FormData(event.currentTarget)))
          }}>
            <fieldset disabled={pending} className="grid min-w-0 gap-5 sm:grid-cols-2">
              <Field label="Category">
                <select name="category" defaultValue={user.interviewType === 'hr' ? 'hr' : 'technical'}>
                  <option value="technical">Technical</option>
                  <option value="hr">HR</option>
                  <option value="behavioral">Behavioral</option>
                  <option value="situational">Situational</option>
                </select>
              </Field>
              <Field label="Difficulty">
                <select name="difficulty">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </Field>
              <button className="primary justify-self-start sm:col-span-2">Generate question</button>
            </fieldset>
          </form>
        )}
        {pending && <p role="status" className="mt-5">Preparing your preview…</p>}
        {error && <p role="alert" className="mt-5 text-rust">{error}</p>}
        {question && (
          <form className="mt-8 grid gap-5 border-t border-ink/25 pt-7" onSubmit={event => {
            event.preventDefault()
            send('/ai/evaluate', { questionId: question.id, answer })
          }}>
            <p className="text-sm text-sage">{question.topic} · {question.difficulty}</p>
            <h2 className="font-serif text-3xl">{question.text}</h2>
            <Field label="Your answer">
              <textarea className="rounded-md border border-ink/45 bg-white/40 p-3 text-base font-normal"
                name="answer" rows={5} required maxLength={3000} disabled={pending} value={answer}
                onChange={event => { setAnswer(event.target.value); setFeedback(null) }} />
            </Field>
            <button className="primary justify-self-start" disabled={pending || !answer.trim()}>Evaluate answer</button>
          </form>
        )}
        {feedback && <Feedback data={feedback} mock={mock} />}
      </section>
    </main>
  )
}
