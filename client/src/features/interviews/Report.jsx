import { Link } from 'react-router'
import { Ring } from './Progress.jsx'
import { elapsed, date, score, practiceUrl } from './common.jsx'

const metrics = { technicalAccuracy: 'Accuracy', relevance: 'Relevance', clarity: 'Clarity', completeness: 'Completeness' }
export function Review({ row, run, busy, reload }) {
  const { feedback, question, status } = row
  return <div className="space-y-4 reveal">
    <p className="muted">{question.topic} · {question.category}</p>
    <h3 className="font-serif text-2xl">{question.text}</h3>
    {row.text && <div><p className="muted">Your answer</p><p className="answer">{row.text}</p></div>}
    {status === 'skipped' && <p>Skipped · No credit</p>}
    {status === 'unanswered' && <p>Time expired · Unanswered</p>}
    {status === 'failed' && <div role="alert">Answer saved. Evaluation failed.
      {row.failure === 'AI_DAILY_LIMIT' && ' Daily AI limit reached. Retry after midnight UTC.'}
      {row.failure === 'AI_UNAVAILABLE' && ' Local AI is unavailable.'}
      {row.failure === 'AI_TIMEOUT' && ' The model timed out.'}
      {row.failure === 'AI_BUSY' && ' Wait for the model to become available.'}
      <button className="action ml-2" disabled={busy} onClick={() => run('retry', { questionId: question.id })}>Retry evaluation</button>
    </div>}
    {status === 'processing' && <p>Evaluation in progress. <button className="action" onClick={reload}>Check status</button></p>}
    {feedback && <>
      <p className="display text-sage">Feedback · {score(feedback.overall)}</p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">{Object.entries(metrics).map(([key, name]) =>
        feedback[key] != null && <div key={key}><dt className="muted">{name}</dt><dd>{feedback[key]}/100<progress className="mt-1" aria-label={name} value={feedback[key]} max={100} /></dd></div>)}</dl>
      <div className="duo">
        {feedback.strengths.length > 0 && <div className="tint">
          <h4 className="font-semibold">What went well</h4>
          {feedback.strengths.map((line,i) => <p key={i}>{line}</p>)}
        </div>}
        <div className="warm"><h4 className="font-semibold">Gaps & improvements</h4>
          {feedback.improvements.map((line,i) => <p key={i}>{line}</p>)}</div>
      </div>
      <details className="rule"><summary className="font-semibold">Suggested structure</summary>
        <ol className="list-decimal pl-6">{feedback.suggestedStructure.map((s,i) => <li key={i}>{s}</li>)}</ol></details>
      <details className="rule"><summary className="font-semibold">Example answer</summary><p className="answer">{feedback.improvedAnswer}</p></details>
    </>}
  </div>
}

export default function Report({ item, ...controls }) {
  const single = item.kind === 'practice'
  const weak = item.breakdown.slice().sort((a, b) => a.score - b.score)[0]
  const notes = key => [...new Set(item.review.flatMap(row => row.feedback?.[key] ?? []))].slice(0, 3)
  return <>
    <p className="eyebrow">{single ? 'Practice report' : 'Interview report'}</p>
    <div className="report-head">
      <Ring value={item.overall} caption="Overall" />
      <div>
    <h2 className="section-heading">{item.unresolved ? 'Evaluation incomplete' :
      item.overall == null ? 'No evaluated answers' : 'Session summary'}</h2>
    <p>{item.answered} answered · {item.skipped} skipped · {item.unresolved} awaiting evaluation</p>
    <p className="muted">{date(item.completedAt)} · {elapsed(item)} elapsed{item.expired ? ' · Time expired' : ''}</p>
    <p className="muted mt-4">{item.provider === 'mock' ? 'Scripted examples only. These scores do not measure readiness.' :
      'Educational estimates only. Check claims independently.'} Skips and unanswered questions earn no credit.</p></div></div>
    {item.unresolved > 0 && <p className="my-3 text-rust">Open the questions below to check or retry evaluation.</p>}
    {item.breakdown.length > 0 && <div className="mt-8">
      <h3 className="section-heading">Topic review</h3>
      {item.breakdown.map(entry => <div className="mb-2" key={entry.topic}>
        <div className="actions justify-between"><span>{entry.topic} ({entry.count})</span><span>{score(entry.score)}</span></div>
        <progress value={entry.score} max={100} aria-label={entry.topic} />
      </div>)}
      {['strengths', 'improvements'].map(key => notes(key).length > 0 && <div key={key} className={key === 'strengths' ? 'tint mt-5' : 'warm mt-5'}>
        <strong>{key === 'strengths' ? 'What worked' : 'Next time'}</strong>
        {notes(key).map(line => <p key={line}>{line}</p>)}
      </div>)}
    </div>}
    <div className="actions my-6">
      {weak && <Link className="action" to={practiceUrl(weak.topic, item.difficulty)}>Revisit {weak.topic}</Link>}
      <Link className="primary" to={single ? '/practice' : '/new'}>{single ? 'Practice another question' : 'New interview'}</Link>
      {single && <Link className="action" to="/history?kind=practice">Practice history</Link>}
    </div>
    <h3 className="section-heading">Question review</h3>
    {item.review.map((row, index) => <details className="rule" key={row.question.id}
      open={single || ['failed', 'processing'].includes(row.status)}>
      <summary className="mb-3 cursor-pointer font-semibold">Question {index + 1} · {row.question.topic} · {row.status}{row.feedback && ' · ' + score(row.feedback.overall)}</summary>
      <Review row={row} {...controls} />
    </details>)}
  </>
}
