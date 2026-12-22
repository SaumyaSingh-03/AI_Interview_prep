import { useId, useState } from 'react'
import { Plus, X } from 'lucide-react'

export function Choices({ title, name, options, value, onChange, cards }) {
  return <fieldset>
    <legend className="mb-2">{title}</legend>
    <div className={'choices' + (cards ? ' cards' : '')}>
      {options.map(item => {
        const [id, label, description, Icon] = Array.isArray(item) ? item : [item, item]
        return <label key={id}>
          <input className="sr-only" type="radio" name={name} value={id} checked={value === id}
            onChange={() => onChange(id)} required />
          {Icon && <Icon size={20} />}<span>{label}{description && <small>{description}</small>}</span>
        </label>
      })}
    </div>
  </fieldset>
}

export function Chips({ label, name, value, onChange, options, limit = 5, optional = false }) {
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const id = useId()
  const includes = text => value.some(v => v.toLowerCase() === text.toLowerCase())
  const matches = options.filter(t => !includes(t) && t.toLowerCase().includes(query.trim().toLowerCase()))
  function add(text) {
    const next = [...value, ...text.split(',').map(s => s.trim()).filter(Boolean)]
    if (next.length === value.length || next.length > limit || next.some(t => t.length > 50) ||
        new Set(next.map(t => t.toLowerCase())).size !== next.length) {
      return setError('Choose up to ' + limit + ' distinct entries of 1–50 characters.')
    }
    setError('')
    onChange(next)
    setQuery('')
  }
  return <div className="chips">
    <label htmlFor={id}>{label}{optional && ' (optional)'} · {value.length}/{limit}</label>
    <div className="actions">
      {value.map((t, i) => <button type="button" className="pill" key={t} aria-label={'Remove ' + t}
        onClick={() => { onChange(value.filter((_, j) => j !== i)); setError('') }}>{t}<X size={15} /></button>)}
    </div>
    <div className="flex gap-2">
      <input type="text" id={id} placeholder="Search or add your own" value={query} aria-describedby={id + '-hint'}
        onChange={e => { setQuery(e.target.value); setError('') }}
        onKeyDown={e => {
          if (['Enter', ','].includes(e.key) && !e.nativeEvent.isComposing) { e.preventDefault(); add(query) }
        }} />
      <button disabled={!query.trim()} type="button" className="secondary" onClick={() => add(query)}>Add</button>
    </div>
    <input type="hidden" name={name} value={[...value, query.trim()].filter(Boolean).join(',')} />
    <p id={id + '-hint'} className="muted">Press Enter to add a topic or choose a suggestion.</p>
    {error && <p role="alert">{error}</p>}
    {value.length < limit && <div className="actions">
      {matches.slice(0, 6).map(t => <button type="button" key={t} className="pill suggest" onClick={() => add(t)}>
        <Plus size={15} />{t}</button>)}
    </div>}
  </div>
}
