import { useState } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'

export function Field({ label, hint, children, ...props }) {
  const [show, setShow] = useState(false)
  if (props.type === 'password') return <div className="grid gap-1.5 text-sm font-semibold">
    <label htmlFor={props.name}>{label}</label>
    <div className="password"><input required {...props} id={props.name} type={show ? 'text' : 'password'}
      aria-describedby={hint ? props.name + '-hint' : undefined} />
      <button className="icon" type="button" aria-label={(show ? 'Hide ' : 'Show ') + label.toLowerCase()} onClick={() => setShow(!show)}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
    {hint && <span className="muted" id={props.name + '-hint'}>{hint}</span>}
  </div>
  return (
    <label className="grid gap-1.5 text-sm font-semibold">
      {label}
      {children || <input required {...props} />}
      {hint && <span className="font-normal text-ink/75">{hint}</span>}
    </label>
  )
}

export function Form({ onSave, action, children, success }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [edited, setEdited] = useState(false)
  const [saved, setSaved] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    setSaved(false)
    try {
      await onSave(Object.fromEntries(new FormData(event.currentTarget)))
      setSaved(true)
      setEdited(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="account-form" onSubmit={submit} onChange={() => { setEdited(true); setSaved(false) }}>
      <fieldset disabled={pending} className="grid min-w-0 gap-5">
        {children}
        {error && <p role="alert" className="text-rust">{error}</p>}
        {edited && success && <p className="muted">Unsaved changes</p>}
        {saved && success && <p role="status" className="text-sage">{success}</p>}
        <button className="primary justify-self-start">
          {pending ? 'Please wait…' : action}<ArrowRight size={17} aria-hidden="true" />
        </button>
      </fieldset>
    </form>
  )
}

export function validatePassword(value) {
  if (value.trim().length < 12 || new TextEncoder().encode(value).length > 72) {
    throw Error('Use at least 12 characters and no more than 72 UTF-8 bytes.')
  }
}

export function NameField({ name }) {
  return <Field label="Full name" name="fullName" autoComplete="name" minLength={2}
    defaultValue={name} maxLength={80} hint="Use letters, spaces, periods, apostrophes or hyphens." />
}
