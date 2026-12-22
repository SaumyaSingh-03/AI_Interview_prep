import { ArrowUpRight, CodeXml, MessagesSquare, ChartSpline } from 'lucide-react'
import { Link } from 'react-router'
import { useState } from 'react'
import { Artwork } from './shared/Brand.jsx'

const examples = [
  [CodeXml, 'Technical', 'How would you find the slowest step in a database query?', 'Start with a baseline, inspect the query plan, then compare results.'],
  [MessagesSquare, 'HR', 'How would you describe a project you’re proud of?', 'Choose one concrete example. Explain your own contribution and what changed.'],
  [ChartSpline, 'Behavioral', 'Tell me about a time you disagreed with a teammate.', 'Describe both perspectives and how you reached a decision together.'],
]
export default function Landing({ user }) {
  const [index, select] = useState(0)
  const [, , question, hint] = examples[index]
  const cta = <Link className="primary" to={user ? '/dashboard' : '/register'}>Start practicing <ArrowUpRight size={19} /></Link>
  return <main>
    <section className="hero">
      <div>
        <p className="eyebrow">Interview preparation</p>
        <h1>Find your<br /><em>interview voice.</em></h1>
        <p className="lead">Practice technical and HR interviews at your own pace. Turn each answer into a clearer next step.</p>
        <div className="actions">{cta}<a className="action" href="#workflow">Explore how it works ↓</a></div>
      </div>
      <img src="/conversation.svg" width="500" height="450" alt="" />
    </section>
    <section className="split band" id="workflow" tabIndex={-1}>
      <div><p className="eyebrow">How it works</p><h2 className="title">A better way<br />to <em>prepare.</em></h2>
        <ol className="steps">{['Choose a role, topic and difficulty.', 'Write your answer, one question at a time.', 'Review feedback and revisit tricky topics.'].map((s,i) =>
          <li key={s}><b>0{i+1}</b> {s}</li>)}</ol>
      </div>
      <div className="paper">
        <p className="eyebrow">Illustrative practice question</p>
        <div className="choices">{examples.map(([Icon, label], i) =>
          <button key={label} onClick={() => select(i)} aria-pressed={index === i}><Icon size={17} />{label}</button>)}</div>
        <div aria-live="polite"><h3 className="display my-7">{question}</h3>
          <p className="tint"><strong>Try this approach</strong><br />{hint}</p></div>
      </div>
    </section>
    <section className="feature band">
      <Artwork /><div><p className="eyebrow">Feedback & progress</p>
        <h2 className="title">See what <em>changes.</em></h2>
        <p className="lead">Check your reasoning on technical questions and refine the stories you tell in HR rounds. Review each answer alongside suggestions, then track practice days and topic trends. Simulated feedback is clearly marked.</p>
        {cta}</div>
    </section>
  </main>
}
