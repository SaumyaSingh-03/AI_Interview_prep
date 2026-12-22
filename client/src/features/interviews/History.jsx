import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Search } from 'lucide-react'
import { Field } from '../../shared/Form.jsx'
import { categories, date, elapsed, Options, Pending, practiceUrl, Provider, score, SessionLink, useResource } from './common.jsx'

function Entry({ item, remove, disabled, owner }) {
  const { category, count, difficulty, minutes, mode, targetRole, topics } = item
  const practice = item.kind === 'practice'
  return <article className="rule grid min-w-0 items-center gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
    <div>
      <div className="actions"><span className="pill">{item.status}</span><span className="muted">{date(item.updatedAt)}{item.completedAt && ' · ' + elapsed(item)}</span></div>
      <h2 className="my-1 font-serif text-2xl">{item.title}</h2>
      <p className="muted mb-2">{item.category} · {item.mode} · {item.difficulty} · {item.count} {practice ? 'question' : 'questions'}</p>
      <Provider mode={item.provider} /> · {item.unresolved ? 'Incomplete evaluation' : score(item.overall)}
    </div>
    <div className="actions">
      <SessionLink item={item} />
      <details className="more"><summary>More</summary>
      <Link className="secondary" to={practice ? practiceUrl(item.topics[0], item.difficulty) : '/new'}
        state={{ owner, settings: { category, count, difficulty, minutes, mode, targetRole, topics } }}>Try again</Link>
      <button className="action" disabled={disabled} onClick={() => remove(item)}>Delete</button></details>
    </div>
  </article>
}

export default function History({ session }) {
  const [params, setParams] = useSearchParams()
  const resource = useResource(session, '/interviews?' + params)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { data } = resource
  function page(n) {
    const query = new URLSearchParams(params)
    query.set('page', n)
    setParams(query)
  }
  async function remove(item) {
    if (!window.confirm('Permanently delete “' + item.title + '” and its answers? This cannot be undone.')) return
    setBusy(true)
    setError('')
    try {
      await session.authenticatedRequest('/interviews/' + item.id, { method: 'DELETE', body: {} })
      if (data.items.length === 1 && data.page > 1) page(data.page - 1)
      else resource.reload()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <>
    <p className="eyebrow">Your archive</p>
    <h1 className="title">{params.get('kind') === 'practice' ? 'Practice history' : 'Interview history'}</h1>
    <form key={params.toString()} className="paper filters mb-4 grid items-end gap-3" onSubmit={event => {
      event.preventDefault()
      setParams(Object.fromEntries([...new FormData(event.currentTarget)].filter(([, value]) => value)))
    }}>
      <Field label={<span className="flex items-center gap-1"><Search size={16} />Search</span>} name="search" type="search" required={false} defaultValue={params.get('search') ?? ''} maxLength={80} />
      <Field label="Activity"><select name="kind" defaultValue={params.get('kind') ?? 'interview'}>
        <option value="interview">Interviews</option><option value="practice">Practice</option></select></Field>
      <Field label="Status"><select name="status" defaultValue={params.get('status') ?? ''}>
        <option value="">All</option><Options items={['active', 'paused', 'ready', 'completed', 'generating', 'failed']} /></select></Field>
      <Field label="Category"><select name="category" defaultValue={params.get('category') ?? ''}>
        <option value="">All</option><Options items={categories} /></select></Field>
      <Field label="Sort by"><select name="sort" defaultValue={params.get('sort') ?? 'recent'}>
        <Options items={['recent', 'oldest', 'score']} /></select></Field>
      <button className="primary justify-self-start">Apply filters</button>
    </form>
    {!!params.size && <div className="actions mb-6">
      {Array.from(params).map(([key, value]) => <span className="pill" key={key}>{key} · {value}</span>)}
      <Link className="action" to="/history">Reset filters</Link>
    </div>}
    {error && <p role="alert">{error}</p>}
    {!data ? <Pending resource={resource} /> : <>
      {!data.items.length && <p>No matching records. <Link className="action" to="/new">Start an interview</Link></p>}
      {data.items.map(item => <Entry owner={session.user?.id} item={item} key={item.id} remove={remove} disabled={busy} />)}
      {data.pages > 1 && <div className="actions">
        <button className="secondary" disabled={data.page <= 1} onClick={() => page(data.page - 1)}>Previous</button>
        {data.page} / {data.pages}
        <button className="secondary" disabled={data.page >= data.pages} onClick={() => page(data.page + 1)}>Next</button>
      </div>}
    </>}
  </>
}
