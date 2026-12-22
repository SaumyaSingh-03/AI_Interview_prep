import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'

export const roles = ['Software Developer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
  'Java Developer', 'Data Analyst', 'Machine Learning Engineer', 'AI Engineer', 'Cloud Engineer']
export const topics = ['Data Structures and Algorithms', 'Object-Oriented Programming', 'Database Management Systems',
  'Operating Systems', 'Computer Networks', 'Java', 'Python', 'JavaScript', 'React', 'Node.js', 'SQL',
  'Machine Learning', 'Artificial Intelligence', 'Cloud Computing', 'System Design', 'Software Engineering']
export const difficulties = ['beginner', 'intermediate', 'advanced']
export const categories = ['technical', 'hr', 'behavioral', 'mixed']
export const label = value => value === 'hr' ? 'HR' : value[0].toUpperCase() + value.slice(1)
export const date = value => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export const score = value => value == null ? '—' : value + '/100'
export const practiceUrl = (topic, difficulty = 'beginner') =>
  '/practice?' + new URLSearchParams({ topic, difficulty })

export function splitList(text, limit) {
  const values = text.split(',').map(x => x.trim())
  if (values.length > limit || values.some(x => !x || x.length > 50) ||
      new Set(values.map(x => x.toLowerCase())).size !== values.length) {
    throw Error('Use up to ' + limit + ' distinct entries, each 1–50 characters long.')
  }
  return values
}

export function Options({ items }) {
  return items.map(value => <option key={value} value={value}>{typeof value === 'string' ? label(value) : value}</option>)
}

export function Suggestions() {
  return <>
    <datalist id="roles"><Options items={roles} /></datalist>
    <datalist id="topics"><Options items={topics} /></datalist>
  </>
}

export function useResource(session, path) {
  const [state, setState] = useState({})
  const [attempt, setAttempt] = useState(0)
  const { authenticatedRequest } = session
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setState({})
    authenticatedRequest(path, { signal }).then(data => {
      if (!signal.aborted && data) setState({ path, data })
    }).catch(error => {
      if (!signal.aborted) setState({ path, error: error.message })
    })
    return () => controller.abort()
  }, [path, attempt, authenticatedRequest])
  return {
    ...(state.path === path ? state : {}),
    reload: useCallback(() => setAttempt(n => n + 1), []),
    update: data => setState({ path, data }),
  }
}

export function Pending({ resource }) {
  return resource.error ? (
    <div role="alert"><p>{resource.error}</p><button className="action" onClick={resource.reload}>Retry</button></div>
  ) : (
    <div role="status" className="space-y-4 motion-safe:animate-pulse">
      Loading…<div className="h-6 w-1/2 bg-ink/10" /><div className="h-20 bg-ink/5" />
    </div>
  )
}

export function elapsed(item) {
  const seconds = Math.max(0, Math.round((Date.parse(item.completedAt || item.serverTime) - Date.parse(item.startedAt)) / 1000))
  if (!Number.isFinite(seconds)) return '—'
  return (seconds >= 60 ? Math.floor(seconds / 60) + ' min ' : '') + seconds % 60 + ' sec'
}

export function Provider({ mode }) {
  return <span className="pill">{mode === 'mock' ? 'Simulated · mock AI' : 'Local model · ' + mode}</span>
}

export function SessionLink({ item, prominent = false }) {
  return <Link className={prominent ? 'primary' : 'action'} to={'/interviews/' + item.id}>
    {item.status === 'completed' ? 'View report' : item.status === 'ready' ? 'Start' : 'Continue'}
  </Link>
}
