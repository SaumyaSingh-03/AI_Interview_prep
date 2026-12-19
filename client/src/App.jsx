import { AudioLines } from 'lucide-react'
import ConnectionStatus from './features/health/ConnectionStatus.jsx'

export default function App() {
  return (
    <div className="mx-auto flex min-h-svh max-w-[1480px] flex-col px-[6vw]">
      <header className="flex items-center justify-between border-b border-ink/25 py-6 md:py-8">
        <div className="flex items-center gap-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
          <AudioLines className="mb-1 text-rust" size={32} strokeWidth={2.5} />
          Rehearsal
        </div>
        <span className="text-xs font-semibold tracking-widest uppercase">Preview</span>
      </header>
      <main className="grid flex-1 items-center gap-8 py-12 md:grid-cols-[1.2fr_1fr] md:py-20">
        <section>
          <p className="mb-7 flex items-center gap-3 text-xs font-bold tracking-[0.18em] text-rust uppercase">
            <span className="h-px w-9 bg-current" /> Interview preparation
          </p>
          <h1 className="font-serif text-[clamp(3.25rem,7.6vw,7.75rem)] leading-[0.98] tracking-[-0.05em]">
            Find your<br /><em className="text-rust">interview voice.</em>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink/80">
            A space to practice technical and HR interviews, get feedback, and see how your answers improve.
          </p>
        </section>
        <img src="/conversation.svg" width="500" height="450" alt=""
          className="mx-auto w-4/5 max-w-lg md:w-full" />
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/25 py-5">
        <p className="text-sm text-ink/75">Phase 01 &nbsp; / &nbsp; Foundation</p>
        <ConnectionStatus />
      </footer>
    </div>
  )
}
