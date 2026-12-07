import { Link } from 'react-router-dom';
import { ArrowRight, FileUp, Sparkles, ClipboardCheck, BarChart3, ShieldCheck, BookMarked } from 'lucide-react';
import Reveal from '../components/Reveal';

const steps = [
  { icon: FileUp, title: 'Upload your notes', text: 'Drop in a PDF, PPT, PPTX, DOC, or DOCX. We extract the readable content securely on the server.' },
  { icon: Sparkles, title: 'Generate a practice test', text: 'Pick question types and count. NoteIQ builds SCQ, MCQ, or numerical questions from your material.' },
  { icon: ClipboardCheck, title: 'Attempt and review', text: 'Submit once, get graded instantly, and study explanations with the correct answers revealed after submission.' },
];

const features = [
  { icon: ShieldCheck, title: 'Security-first by design', text: 'Secrets stay on the backend. Sessions use HTTP-only cookies, validation, rate limits, and ownership checks.' },
  { icon: BookMarked, title: 'Built from your material', text: 'Questions are generated from the document you upload, not from a hardcoded question bank.' },
  { icon: BarChart3, title: 'Track real progress', text: 'Dashboard stats, test history, and detailed result breakdowns help you see where to focus next.' },
];

export default function Landing() {
  return (
    <div>
      <section className="container-shell py-16 sm:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
          <Reveal>
            <div className="eyebrow">A quieter way to revise</div>
            <h1 className="mt-5 max-w-3xl font-display text-5xl font-bold leading-[0.98] tracking-tight text-ink sm:text-6xl lg:text-7xl">
              Your notes, <span className="text-rust-600">pressed</span> into practice.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
              NoteIQ turns study documents into focused practice tests. Upload what you already know, answer questions that matter, and review every explanation in one calm workspace.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="btn-primary">Create your account <ArrowRight size={16} /></Link>
              <Link to="/login" className="btn-secondary">I already have an account</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              {['No hardcoded questions', 'SCQ · MCQ · NAT', 'PDF · PPT · DOC support'].map((item) => (
                <span key={item} className="badge">{item}</span>
              ))}
            </div>
          </Reveal>

          <Reveal delay={120}>
          <div className="card relative overflow-hidden p-6 sm:p-8">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold-100/80" />
            <div className="absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-olive-100/80" />
            <div className="relative">
              <div className="font-mono text-[11px] uppercase tracking-[.18em] text-olive-700">Sample test card</div>
              <div className="mt-4 rounded-2xl border-2 border-paper-400 bg-paper-100 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-2xl font-bold text-ink">Cell Biology Review</p>
                    <p className="mt-1 text-sm text-ink-muted">Generated from lecture-notes.docx</p>
                  </div>
                  <span className="rounded-lg bg-gold-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-gold-600 border border-gold-600/20">10 Qs</span>
                </div>
                <div className="mt-5 space-y-3">
                  {['Single correct', 'Multiple correct', 'Numerical answer'].map((type, i) => (
                    <div key={type} className="flex items-center gap-3 rounded-xl border border-paper-400 bg-paper-50 px-4 py-3 text-sm">
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-olive-600 font-mono text-xs font-bold text-paper-50">{i + 1}</span>
                      <span className="font-medium text-ink">{type}</span>
                      <span className="ml-auto font-mono text-[11px] text-ink-faint">ready</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 rounded-xl bg-olive-600 px-4 py-3 text-sm font-semibold text-paper-50">
                  Grade revealed after submission, with explanations.
                </div>
              </div>
            </div>
          </div>
          </Reveal>
        </div>
      </section>

      <section id="how-it-works" className="border-y-2 border-paper-400 bg-paper-200/50 py-16 sm:py-20">
        <div className="container-shell">
          <Reveal>
            <div className="max-w-2xl">
              <div className="eyebrow">How it works</div>
              <h2 className="mt-3 font-display text-4xl font-bold text-ink sm:text-5xl">Three steps, no clutter.</h2>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step, i) => (
              <Reveal key={step.title} delay={i * 90}>
                <div className="card h-full p-6">
                  <div className="flex items-center justify-between">
                    <div className="grid h-12 w-12 place-items-center rounded-xl border-2 border-paper-400 bg-paper-100 text-olive-700">
                      <step.icon size={22} />
                    </div>
                    <span className="font-mono text-xs text-ink-faint">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-bold text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-16 sm:py-20">
        <div className="grid gap-5 md:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 90}>
              <div className="card-soft h-full p-6">
                <f.icon size={22} className="text-rust-600" />
                <h3 className="mt-4 text-lg font-bold text-ink">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <div className="card mt-10 flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center">
            <div>
              <div className="eyebrow">Start small</div>
              <h2 className="mt-2 font-display text-3xl font-bold text-ink">One document is enough to begin.</h2>
              <p className="mt-2 text-sm text-ink-muted">Create an account, verify your email, and generate your first practice test.</p>
            </div>
            <Link to="/register" className="btn-primary shrink-0">Get started <ArrowRight size={16} /></Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
