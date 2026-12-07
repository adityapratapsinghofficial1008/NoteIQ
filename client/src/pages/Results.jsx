import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, XCircle, MinusCircle, Award } from 'lucide-react';
import { attemptsApi, getErrorMessage } from '../services/api';
import { Spinner } from '../components/Spinner';
import TypeBadge from '../components/TypeBadge';
import { formatDateTime, gradeTone } from '../utils/format';
import Reveal from '../components/Reveal';

function formatAnswer(value) {
  if (value === null || value === undefined || value === '') return 'Not answered';
  if (Array.isArray(value)) return value.length ? value.join(', ') : 'Not answered';
  return String(value);
}

export default function Results() {
  const { attemptId } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await attemptsApi.get(attemptId);
        setResult(data.data.result);
      } catch (error) {
        toast.error(getErrorMessage(error, 'Could not load this result.'));
      } finally {
        setLoading(false);
      }
    })();
  }, [attemptId]);

  if (loading) return <div className="card grid place-items-center p-16"><div className="flex items-center gap-3 text-ink-muted"><Spinner /> Loading result…</div></div>;
  if (!result) {
    return <div className="card p-8 text-center"><h2 className="font-display text-2xl font-bold">Result not found</h2><Link to="/history" className="btn-primary mt-6">Go to history</Link></div>;
  }

  const stats = [
    { label: 'Score', value: `${result.obtainedMarks}/${result.totalMarks}`, icon: Award },
    { label: 'Percentage', value: `${result.percentage}%`, icon: CheckCircle2 },
    { label: 'Correct', value: result.correctAnswersCount, icon: CheckCircle2 },
    { label: 'Incorrect', value: result.incorrectAnswersCount, icon: XCircle },
    { label: 'Unanswered', value: result.unansweredCount, icon: MinusCircle },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link to="/history" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"><ArrowLeft size={15} /> History</Link>
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="eyebrow">Result</div>
            <h1 className="mt-2 font-display text-4xl font-bold text-ink">{result.testName}</h1>
            <p className="mt-2 text-sm text-ink-muted">Submitted {formatDateTime(result.submittedAt)}</p>
          </div>
          <div className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 font-display text-3xl font-bold ${gradeTone(result.grade)}`}>
            <span className="font-mono text-xs uppercase tracking-[.14em]">Grade</span>{result.grade}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 60}>
            <div className="card p-4">
              <div className="flex items-center gap-2 text-ink-muted"><s.icon size={16} /><span className="font-mono text-[10px] uppercase tracking-[.14em]">{s.label}</span></div>
              <div className="mt-2 font-display text-2xl font-bold text-ink">{s.value}</div>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="space-y-5">
        {result.answers.map((item, i) => {
          const tone = item.isCorrect ? 'border-olive-600/30' : item.isUnanswered ? 'border-gold-600/30' : 'border-rust-600/30';
          const status = item.isCorrect ? { text: 'Correct', cls: 'bg-success-50 text-success-600', Icon: CheckCircle2 }
            : item.isUnanswered ? { text: 'Unanswered', cls: 'bg-gold-50 text-gold-600', Icon: MinusCircle }
            : { text: 'Incorrect', cls: 'bg-danger-50 text-danger-600', Icon: XCircle };
          return (
            <Reveal key={item.index} delay={Math.min(i, 6) * 55}>
            <div className={`card border-2 p-5 sm:p-6 ${tone}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-olive-700">Q{i + 1}</span>
                <TypeBadge type={item.questionType} />
                <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${status.cls}`}><status.Icon size={13} /> {status.text}</span>
                <span className="ml-auto font-mono text-xs text-ink-muted">{item.obtainedMarks} mark</span>
              </div>
              <p className="mt-3 text-base font-medium leading-relaxed text-ink">{item.question}</p>
              {item.options?.length ? (
                <div className="mt-3 space-y-1 text-sm text-ink-soft">
                  {item.options.map((opt) => <div key={opt.id}><span className="font-mono font-semibold text-olive-700">{opt.id}.</span> {opt.text}</div>)}
                </div>
              ) : null}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-paper-200/70 p-3 text-sm"><div className="font-mono text-[10px] uppercase tracking-[.12em] text-ink-faint">Your answer</div><div className="mt-1 font-medium text-ink">{formatAnswer(item.submittedAnswer)}</div></div>
                <div className="rounded-xl bg-olive-50 p-3 text-sm"><div className="font-mono text-[10px] uppercase tracking-[.12em] text-olive-700">Correct answer</div><div className="mt-1 font-medium text-ink">{formatAnswer(item.correctAnswer)}</div></div>
              </div>
              <div className="mt-3 rounded-xl border border-paper-300 bg-paper-50 p-3 text-sm text-ink-soft">
                <span className="font-mono text-[10px] uppercase tracking-[.12em] text-ink-faint">Explanation</span>
                <p className="mt-1 leading-relaxed">{item.explanation}</p>
              </div>
            </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
