import Logo from '../components/Logo';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="container-shell grid min-h-[calc(100vh-160px)] items-center py-10 lg:grid-cols-[1fr_1fr] lg:gap-10">
      <div className="hidden lg:block">
        <div className="card max-w-xl p-10">
          <div className="eyebrow">The NoteIQ Study Archive</div>
          <h1 className="mt-4 font-display text-5xl font-bold leading-[1.05] text-ink">
            Turn your notes into a <span className="text-rust-600">proper test</span>.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-ink-soft">
            Upload study material, generate questions, and review every answer with clear explanations. No noise, just focused practice.
          </p>
          <div className="mt-8 grid gap-3 text-sm text-ink-soft">
            {['PDF, PPT, PPTX, DOC, and DOCX support', 'SCQ, MCQ, and numerical questions', 'Secure backend grading and history'].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-xl border border-paper-400 bg-paper-100 px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-olive-600" /> {item}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 lg:hidden"><Logo /></div>
        <div className="card p-7 sm:p-8">
          <div className="eyebrow">NoteIQ Account</div>
          <h2 className="mt-3 font-display text-3xl font-bold text-ink">{title}</h2>
          {subtitle && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}
