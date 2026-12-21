import { Link } from 'react-router'
import { date, score, practiceUrl } from './common.jsx'

const metrics = { technicalAccuracy: 'Accuracy', relevance: 'Relevance', clarity: 'Clarity', completeness: 'Completeness' }
export function Review({ row, run, busy, reload }) {
  const { feedback, question, status } = row
  return <div className="space-y-4">
    <p className="muted">{question.topic} · {question.category}</p>
    <h3 className="font-serif text-2xl">{question.text}</h3>
    {row.text && <div><p className="muted">Your answer</p><p className="whitespace-pre-wrap">{row.text}</p></div>}
    {status === 'skipped' && <p>Skipped · No credit</p>}
    {status === 'unanswered' && <p>Time expired · Unanswered</p>}
    {status === 'failed' && <div role="alert">Answer saved. Evaluation failed.
      {row.failure === 'AI_DAILY_LIMIT' && ' Daily AI limit reached. Retry after midnight UTC.'}
      {row.failure === 'AI_TIMEOUT' && ' The model timed out.'}
      {row.failure === 'AI_BUSY' && ' Wait for the model to become available.'}
      <button className="action ml-2" disabled={busy} onClick={() => run('retry', { questionId: question.id })}>Retry evaluation</button>
    </div>}
    {status === 'processing' && <p>Evaluation in progress. <button className="action" onClick={reload}>Check status</button></p>}
    {feedback && <>
      <p className="font-semibold text-sage">Feedback · {score(feedback.overall)}</p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">{Object.entries(metrics).map(([key, name]) =>
        feedback[key] != null && <div key={key}><dt className="muted">{name}</dt><dd>{feedback[key]}/100</dd></div>)}</dl>
      {[
        ['Strengths', feedback.strengths], ['Gaps & improvements', feedback.improvements],
        ['Suggested structure', feedback.suggestedStructure], ['Example answer', [feedback.improvedAnswer]],
      ].map(([title, lines]) => lines.length > 0 && <div key={title}>
        <h4 className="font-semibold">{title}</h4>
        {lines.map((line, index) => <p key={index}>{line}</p>)}
      </div>)}
    </>}
  </div>
}

export default function Report({ item, ...controls }) {
  const single = item.kind === 'practice'
  const weak = item.breakdown.slice().sort((a, b) => a.score - b.score)[0]
  const notes = key => [...new Set(item.review.flatMap(row => row.feedback?.[key] ?? []))].slice(0, 3)
  return <>
    <p className="eyebrow">{single ? 'Practice report' : 'Interview report'}</p>
    <h2 className="section-heading">{item.unresolved ? 'Evaluation incomplete' :
      item.overall == null ? 'No evaluated answers' : 'Overall · ' + score(item.overall)}</h2>
    <p>{item.answered} answered · {item.skipped} skipped · {item.unresolved} awaiting evaluation</p>
    <p className="muted">{date(item.completedAt)} · {Math.max(0, Math.round((Date.parse(item.completedAt) -
      Date.parse(item.startedAt)) / 1000))} seconds elapsed{item.expired ? ' · Time expired' : ''}</p>
    <p className="muted mt-4">{item.provider === 'mock' ? 'Scripted examples only. These scores do not measure readiness.' :
      'Educational estimates only. Check claims independently.'} Skips and unanswered questions earn no credit.</p>
    {item.unresolved > 0 && <p className="my-3 text-rust">Open the questions below to check or retry evaluation.</p>}
    {item.breakdown.length > 0 && <div className="mt-8">
      <h3 className="section-heading">Topic review</h3>
      {item.breakdown.map(entry => <div className="mb-2" key={entry.topic}>
        <div className="actions justify-between"><span>{entry.topic} ({entry.count})</span><span>{score(entry.score)}</span></div>
        <progress value={entry.score} max={100} aria-label={entry.topic} />
      </div>)}
      {['strengths', 'improvements'].map(key => notes(key).length > 0 && <div key={key} className="py-3">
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
      <summary className="mb-3 cursor-pointer font-semibold">Question {index + 1} · {row.question.topic} · {row.status}</summary>
      <Review row={row} {...controls} />
    </details>)}
  </>
}
