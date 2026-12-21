import { Link } from 'react-router'
import { Field, Form, NameField, validatePassword } from '../../shared/Form.jsx'

function Preferences({ user, submit }) {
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
      <Field label="Technical skills" name="technicalSkills" defaultValue={user.technicalSkills.join(', ')}
        hint="Separate up to 20 skills with commas." />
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
    <main className="mx-auto grid w-full max-w-5xl flex-1 content-start gap-8 py-12 md:grid-cols-[2fr_3fr] md:py-20">
      <section className="min-w-0">
        <p className="eyebrow">Your account</p>
        <h1 className="title">{security ? 'Security' : 'Your profile'}</h1>
        <p className="mb-6 break-all text-ink/75">{user.email}</p>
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
        <section className="min-w-0">
          <Form action="Save name" success="Name saved." onSave={values => submit('/users/profile', values, 'PATCH')}>
            <NameField name={user.fullName} />
          </Form>
          <h2 className="mt-10 border-t border-ink/25 pt-8 font-serif text-3xl">Interview preferences</h2>
          <p className="mb-6 mt-2 text-sm text-ink/75">{user.onboardingComplete
            ? 'Setup complete. You can change your preferences here.'
            : 'Save your preferences to complete your initial setup.'}</p>
          <Preferences user={user} submit={submit} />
        </section>
      )}
    </main>
  )
}
