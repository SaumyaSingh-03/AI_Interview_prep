import { useState } from 'react'
import Photo from './Photo.jsx'
import { Chips } from '../../shared/Choices.jsx'
import { Theme } from '../../shared/Brand.jsx'
import { topics } from '../interviews/common.jsx'
import { Link } from 'react-router'
import { Field, Form, NameField, validatePassword } from '../../shared/Form.jsx'

function Preferences({ user, submit }) {
  const [skills, setSkills] = useState(user.technicalSkills)
  async function save(values) {
    const technicalSkills = values.technicalSkills.split(',').map(skill => skill.trim())
    if (technicalSkills.length > 20 || technicalSkills.some(s => !s || s.length > 50) ||
      new Set(technicalSkills.map(s => s.toLowerCase())).size !== technicalSkills.length) {
      throw Error('Enter 1–20 distinct skills, each up to 50 characters, separated by commas.')
    }
    await submit('/users/onboarding', { ...values, technicalSkills })
  }
  return (
    <Form action="Save preferences" success="Preferences saved." onSave={save}>
      <Field label="Target role" name="targetRole" defaultValue={user.targetRole} maxLength={100} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Experience level">
          <select name="experienceLevel" defaultValue={user.experienceLevel} required>
            <option value="" disabled>Select level</option>
            <option value="student">Student</option>
            <option value="entry">Entry level</option>
            <option value="mid">Mid-level</option>
            <option value="senior">Senior</option>
          </select>
        </Field>
        <Field label="Interview type">
          <select name="interviewType" defaultValue={user.interviewType} required>
            <option value="" disabled>Select type</option>
            <option value="technical">Technical</option>
            <option value="hr">HR</option>
            <option value="both">Both</option>
          </select>
        </Field>
      </div>
      <Chips name="technicalSkills" label="Technical skills" value={skills} onChange={setSkills} options={topics} limit={20} />
      <Field label="Preparation goals" name="preparationGoals" defaultValue={user.preparationGoals} maxLength={500} />
    </Form>
  )
}

export default function Profile({ session, security }) {
  const { user, submit } = session
  async function change({ currentPassword, newPassword, confirm }) {
    validatePassword(newPassword)
    if (newPassword !== confirm) throw Error('The new passwords do not match.')
    if (newPassword === currentPassword) throw Error('Choose a different password.')
    await submit('/auth/password', { currentPassword, newPassword }, 'PATCH')
  }

  return (
    <main className="workspace split settings">
      <section className="min-w-0">
        <p className="eyebrow">Your account</p>
        <h1 className="title">{security ? 'Security' : 'Your profile'}</h1>
        <p className="mb-6 break-all text-ink/75">{user.email}</p>
        {!security && <div className="paper mb-5"><Photo session={session} /><h2 className="mt-6 mb-2 font-semibold">Appearance</h2><Theme /></div>}
        <Link className="action block" to="/onboarding">Review interview preferences</Link>
        <Link className="text-rust underline underline-offset-4" to={security ? '/profile' : '/password'}>
          {security ? 'Back to profile' : 'Change password'}
        </Link>
      </section>
      {security ? (
        <Form key="security" action="Change password" onSave={change}>
          <p>Changing your password signs you out on all devices.</p>
          <Field label="Current password" name="currentPassword" autoComplete="current-password" type="password" />
          <Field label="New password" name="newPassword" autoComplete="new-password" type="password"
            minLength={12} maxLength={72} hint="At least 12 characters, up to 72 UTF-8 bytes." />
          <Field label="Confirm new password" name="confirm" autoComplete="new-password" type="password" />
        </Form>
      ) : (
        <section className="paper">
          <Form action="Save name" success="Name saved." onSave={values => submit('/users/profile', values, 'PATCH')}>
            <NameField name={user.fullName} />
          </Form>
          <h2 className="mt-10 border-t border-ink/25 pt-8 font-serif text-3xl">Interview preferences</h2>
          <p className="mb-6 mt-2 text-sm text-ink/75">{user.onboardingComplete
            ? 'Setup complete. You can change your preferences here.'
            : 'Save your preferences to complete your initial setup.'}</p>
          <Preferences user={user} submit={submit} />
          <h2 className="section-heading mt-8">Weekly goal</h2>
          <Form action="Save goal" success="Weekly goal saved." onSave={values =>
            submit('/users/profile', { weeklyGoal: Number(values.weeklyGoal) }, 'PATCH')}>
            <Field name="weeklyGoal" label="Answers per week" type="number" min="1" max="100" step="1"
              defaultValue={user.weeklyGoal ?? 10} hint="Monday through Sunday, UTC. Includes topic practice." />
          </Form>
        </section>
      )}
    </main>
  )
}
