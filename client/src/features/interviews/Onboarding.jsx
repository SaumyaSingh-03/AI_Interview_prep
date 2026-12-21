import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Field } from '../../shared/Form.jsx'
import { Suggestions, splitList } from './common.jsx'

const steps = ['Your direction', 'Skills & topics', 'Your preferences', 'Review your plan']

export default function Onboarding({ session }) {
  const { user } = session
  const [step, setStep] = useState(0)
  const [data, setData] = useState({
    targetRole: user.targetRole, experienceLevel: user.experienceLevel,
    technicalSkills: user.technicalSkills.join(', '), preferredTopics: user.preferredTopics?.join(', ') ?? '',
    interviewType: user.interviewType, preparationGoals: user.preparationGoals,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const field = name => ({ name, value: data[name], onChange: e => setData({ ...data, [name]: e.target.value }) })
  function move(n) {
    setStep(n)
    setError('')
  }
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    try {
      if (!data.targetRole.trim()) throw Error('Enter a role.')
      if (step === 0) return move(1)
      const technicalSkills = splitList(data.technicalSkills, 20)
      const preferredTopics = data.preferredTopics.trim() ? splitList(data.preferredTopics, 5) : []
      if (step === 1) return move(2)
      if (!data.preparationGoals.trim()) throw Error('Describe a goal.')
      if (step === 2) return move(3)
      setBusy(true)
      await session.submit('/users/onboarding', { ...data, technicalSkills, preferredTopics })
      navigate('/dashboard', { replace: true })
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return (
    <div className="split">
      <section>
        <p className="eyebrow">Set up your practice</p>
        <h1 className="title">Make it <em className="text-rust">yours.</em></h1>
        <p>We use your choices to suggest topics and tailor questions. You can edit them again anytime.</p>
        <ol className="mt-8 hidden md:block">{steps.map((s, i) =>
          <li key={s} className={'border-t border-ink/20 py-3 ' + (i === step ? 'font-semibold text-rust' : '')}>0{i + 1} &ensp;{s}</li>)}</ol>
      </section>
      <form className="paper" onSubmit={submit}>
        <Suggestions />
        <p role="status" className="eyebrow">Step {step + 1} of 4</p>
        <h2 className="section-heading">{steps[step]}</h2>
        <fieldset disabled={busy} className="grid gap-5" key={step}>
          {step === 0 && <>
            <Field label="Target role" {...field('targetRole')} maxLength={100} list="roles" hint="Choose a role or enter your own." />
            <Field label="Experience level"><select {...field('experienceLevel')} required>
              <option disabled value="">Choose level</option><option value="student">Student</option>
              <option value="entry">Entry level</option><option value="mid">Mid-level</option><option value="senior">Senior</option>
            </select></Field>
          </>}
          {step === 1 && <>
            <Field label="Technical skills" {...field('technicalSkills')} hint="Separate up to 20 skills with commas." />
            <Field label="Preferred topics" {...field('preferredTopics')} list="topics" required={false}
              hint="Optional. Choose one or enter up to five, separated by commas." />
          </>}
          {step === 2 && <>
            <Field label="Preferred interviews"><select required {...field('interviewType')}>
              <option disabled value="">Choose type</option><option value="technical">Technical</option>
              <option value="hr">HR</option><option value="both">Both</option>
            </select></Field>
            <Field label="Preparation goals" {...field('preparationGoals')} maxLength={500} />
          </>}
          {step === 3 && <dl>{Object.entries(data).map(([key, value], i) => <div className="rule" key={key}>
            <dt className="muted">{['Role', 'Experience', 'Skills', 'Topics', 'Interviews', 'Goals'][i]}</dt>
            <dd>{value || 'Use my skills'}</dd>
          </div>)}</dl>}
          {error && <p role="alert" className="text-rust">{error}</p>}
          <div className="actions">
            {step > 0 && <button type="button" className="action" onClick={() => move(step - 1)}>Back</button>}
            <button className="primary">{busy ? 'Saving…' : step === 3 ? 'Complete setup' : 'Next step'}</button>
          </div>
        </fieldset>
      </form>
    </div>
  )
}
