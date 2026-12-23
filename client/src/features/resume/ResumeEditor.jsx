import { useEffect, useRef, useState } from 'react'
import { FileText } from 'lucide-react'
import { Chips } from '../../shared/Choices.jsx'
import { fields, fileType, megabytes, prepare } from './prepare.js'

function Reader({ onRead, disabled }) {
  const [text, setText] = useState('')
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')
  const task = useRef(null)
  useEffect(() => () => task.current?.(), [])
  function parse(value) {
    try {
      const { data, removed } = prepare(value)
      onRead(data, removed ? 'Some lines were excluded or shortened. Check all fields.' : 'Review the extracted details below.')
      setText('')
      setError('')
    } catch (err) { setError(err.message) }
  }
  function open(file) {
    if (!file || reading || disabled) return
    setError('')
    try {
      const type = fileType(file)
      const worker = new Worker(new URL('./extract.worker.js', import.meta.url), { type: 'module' })
      setReading(true)
      const timer = setTimeout(() => finish({ error: 'Reading timed out. Paste the relevant sections instead.' }), 15000)
      task.current = () => { clearTimeout(timer); worker.terminate() }
      function finish({ error, text }) {
        task.current()
        setReading(false)
        if (error) setError(error)
        else parse(text)
      }
      worker.onerror = () => finish({ error: 'Could not read the file. Try pasting its text.' })
      worker.onmessage = ({ data }) => {
        // PDF.js also emits its own worker readiness messages.
        if (data?.type === 'resume-result') finish(data)
      }
      worker.postMessage({ file, type })
    } catch (err) { setError(err.message) }
  }
  return <fieldset disabled={disabled || reading} className="grid gap-3">
    <label className="resume-drop" onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); open(e.dataTransfer.files[0]) }}>
      <FileText aria-hidden="true" />
      <span>Choose a file or drop it here</span>
      <small className="muted">Text PDF or DOCX · up to {megabytes} MB · 12 PDF pages</small>
      <input type="file" className="sr-only" accept=".pdf,.docx" onChange={e => {
        open(e.target.files[0])
        e.target.value = ''
      }} />
    </label>
    {reading && <p role="status">Reading text on this device…</p>}
    <label>Or paste resume text
      <textarea rows={4} value={text} onChange={e => setText(e.target.value)}
        placeholder="Paste relevant experience, skills and projects" />
    </label>
    <button type="button" disabled={!text.trim()} className="secondary" onClick={() => parse(text)}>Review pasted text</button>
    {error && <p role="alert" className="text-rust">{error}</p>}
  </fieldset>
}

export function approved(data) {
  if (!data) throw Error('Read a resume or load your saved profile first.')
  const result = { skills: data.skills, projects: data.projects.filter((_, i) => !data.excluded.includes(i))
    .map(p => p.trim()).filter(Boolean) }
  for (const [key] of fields) result[key] = data[key].trim().replace(/\s+/g, ' ')
  result.projects = result.projects.map(p => p.replace(/\s+/g, ' '))
  if (result.projects.some(p => p.length < 2) || !Object.values(result).some(v => v.length)) {
    throw Error('Keep at least one relevant detail and check your selected projects.')
  }
  return result
}

export default function ResumeEditor({ value, onChange, request, local, onBusy }) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [ideas, setIdeas] = useState([])
  const [busy, setBusy] = useState(false)
  function replace(data, note) {
    onChange(data && { ...data, excluded: [] })
    setMessage(note)
    setIdeas([])
    setError('')
  }
  async function action(method) {
    if (method === 'DELETE' && !window.confirm('Delete your saved resume profile? Existing interview records will remain.')) return
    setError('')
    setMessage('')
    setBusy(true)
    onBusy(true)
    try {
      const suggest = method === 'skills'
      const result = suggest ? await request('/ai/skills', { method: 'POST', body: approved(value) }) :
        await request('/users/resume', { method, body: method === 'POST' ? approved(value) : method === 'DELETE' ? {} : undefined })
      if (!result) return
      if (suggest) {
        setIdeas(result.skills)
        setMessage(result.skills.length ? 'Review the suggestions under Technical skills.' : 'No skills identified.')
      } else if (method === 'GET' && result.resume) replace(result.resume, 'Saved profile loaded.')
      else setMessage({ GET: 'No saved resume profile.', POST: 'Selected details saved.', DELETE: 'Saved profile deleted. Your local review is unchanged.' }[method])
    } catch (err) { setError(err.message) } finally { setBusy(false); onBusy(false) }
  }
  function change(patch) {
    setMessage('')
    onChange({ ...value, ...patch })
  }
  return <div className="resume grid gap-4">
    <p className="muted">Files stay on this device. Review the text and remove names, contact details, IDs and private information. Only selected details are sent when you save, request suggestions or generate questions.</p>
    {!value && <Reader onRead={replace} disabled={busy} />}
    <fieldset disabled={busy} className="grid gap-4">
      <div className="actions">
        {!value && <button type="button" className="action" onClick={() => action('GET')}>Load saved profile</button>}
        <button type="button" className="action" onClick={() => action('DELETE')}>Delete saved profile</button>
      </div>
      {value && <>
        <h2 className="section-heading">Review your resume</h2>
        <Chips label="Technical skills" name="resumeSkills" limit={12} optional options={ideas} value={value.skills}
          onChange={skills => change({ skills })} />
        {fields.map(([key, label, max]) => <label key={key}>{label}
          <textarea rows={2} maxLength={max} value={value[key]} onChange={e => change({ [key]: e.target.value })} />
        </label>)}
        <h3 className="section-heading">Projects</h3>
        {value.projects.map((project, i) => <div key={i} className="grid gap-2">
          <label className="resume-toggle"><input type="checkbox" checked={!value.excluded.includes(i)}
            onChange={e => change({ excluded: e.target.checked ? value.excluded.filter(n => n !== i) : [...value.excluded, i] })} />
            Include project {i + 1}</label>
          <textarea aria-label={'Project ' + (i + 1)} rows={3} maxLength={500} value={project}
            onChange={e => change({ projects: value.projects.map((p, j) => i === j ? e.target.value : p) })} />
        </div>)}
        {value.projects.length < 4 && <button type="button" className="action" onClick={() =>
          change({ projects: [...value.projects, ''] })}>+ Add project</button>}
        <p className="muted">Clear unwanted fields and uncheck unrelated projects. Saving replaces your reusable profile. It’s optional.</p>
        <div className="actions">
          {local && <button type="button" className="action" onClick={() => action('skills')}>Suggest skills with local AI</button>}
          <button type="button" className="secondary" onClick={() => action('POST')}>Save resume profile</button>
          <button type="button" className="action" onClick={() => replace(null, 'Local details cleared.')}>Clear review</button>
        </div>
      </>}
    </fieldset>
    <p role="status" className="muted">{busy ? 'Working…' : message}</p>
    {error && <p role="alert" className="text-rust">{error} Check for contact details or private instructions.</p>}
  </div>
}
