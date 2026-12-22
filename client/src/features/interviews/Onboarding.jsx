import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Field } from '../../shared/Form.jsx'
import { Chips, Choices } from '../../shared/Choices.jsx'
import { Suggestions, splitList, topics } from './common.jsx'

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
      const entries = step === 1 ? Object.fromEntries(new FormData(event.currentTarget)) : data
      const technicalSkills = splitList(entries.technicalSkills, 20)
      const preferredTopics = entries.preferredTopics.trim() ? splitList(entries.preferredTopics, 5) : []
      if (step === 1) {
        setData({ ...data, technicalSkills: technicalSkills.join(', '), preferredTopics: preferredTopics.join(', ') })
        return move(2)
      }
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
        <progress aria-label="Onboarding step" className="mb-6" value={step + 1} max={4} />
        <p role="status" className="eyebrow">Step {step + 1} of 4</p>
        <h2 className="section-heading">{steps[step]}</h2>
        <fieldset disabled={busy} className="grid gap-5 reveal" key={step}>
          {step === 0 && <>
            <Field label="Target role" {...field('targetRole')} maxLength={100} list="roles" hint="Choose a role or enter your own." />
            <Choices title="Experience level" name="experienceLevel" value={data.experienceLevel}
              onChange={experienceLevel => setData({ ...data, experienceLevel })}
              options={[[ 'student','Student'], ['entry','Entry level'], ['mid','Mid-level'], ['senior','Senior']]} />
          </>}
          {step === 1 && <>
            {['technicalSkills', 'preferredTopics'].map((name, i) =>
              <Chips key={name} label={i ? 'Preferred topics' : 'Technical skills'} optional={!!i}
                name={name} limit={i ? 5 : 20} options={topics} value={data[name].split(', ').filter(Boolean)}
                onChange={list => setData({ ...data, [name]: list.join(', ') })} />)}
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
