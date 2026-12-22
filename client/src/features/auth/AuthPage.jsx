import { Artwork } from '../../shared/Brand.jsx'
import { Link } from 'react-router'
import { Field, Form, NameField, validatePassword } from '../../shared/Form.jsx'

export default function AuthPage({ register, session }) {
  async function save(data) {
    if (register) validatePassword(data.password)
    await session.submit(register ? '/auth/register' : '/auth/login', data)
  }

  return (
    <main className="auth">
      <section className="mx-auto w-full max-w-md">
        <p className="eyebrow">{register ? 'Get started' : 'Your account'}</p>
        <h1 className="title">{register ? 'Create an account' : 'Welcome back'}</h1>
        {!register && session.notice && <p role="status" className="mb-5">{session.notice}</p>}
        <Form onSave={save} action={register ? 'Create account' : 'Sign in'}>
          {register && <NameField />}
          <Field label="Email address" name="email" type="email" autoComplete="email" maxLength={254} />
          <Field label="Password" name="password" type="password" maxLength={72}
            autoComplete={register ? 'new-password' : 'current-password'}
            minLength={register ? 12 : 1} hint={register && 'At least 12 characters, up to 72 UTF-8 bytes.'} />
        </Form>
        <p className="mt-7 text-sm">{register ? 'Already registered? ' : 'New to Rehearsal? '}
          <Link className="underline underline-offset-4" to={register ? '/login' : '/register'}>
            {register ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </section>
      <aside><Artwork variant={register ? 'rise' : 'voice'} /><p className="display">{register ? 'Start with one question.' : 'Pick up where you left off.'}</p>
        <p>{register ? 'Choose a role and build your own practice routine.' : 'Your interviews and feedback are saved to your account.'}</p></aside>
    </main>
  )
}
