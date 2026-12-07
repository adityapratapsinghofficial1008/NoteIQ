import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Send, AlertCircle } from 'lucide-react';
import { testsApi, attemptsApi, getErrorMessage } from '../services/api';
import { Spinner } from '../components/Spinner';
import TypeBadge from '../components/TypeBadge';

export default function AttemptTest() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState({});

  useEffect(() => {
    (async () => {
      try {
        const { data } = await testsApi.get(testId);
        setTest(data.data.test);
      } catch (error) {
        toast.error(getErrorMessage(error, 'Could not load this test.'));
      } finally {
        setLoading(false);
      }
    })();
  }, [testId]);

  const questions = test?.questions || [];
  const answeredCount = useMemo(() => questions.filter((q) => {
    const a = answers[q.index];
    if (q.questionType === 'MCQ') return Array.isArray(a) && a.length > 0;
    if (q.questionType === 'NAT') return a !== undefined && a !== '' && a !== null;
    return typeof a === 'string' && a.length > 0;
  }).length, [questions, answers]);

  const setAnswer = (index, value) => setAnswers((prev) => ({ ...prev, [index]: value }));
  const toggleMcq = (index, optionId) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[index]) ? prev[index] : [];
      return { ...prev, [index]: current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId] };
    });
  };

  const submit = async () => {
    if (submitting) return;
    const unanswered = questions.length - answeredCount;
    if (unanswered > 0 && !window.confirm(`You have ${unanswered} unanswered question${unanswered === 1 ? '' : 's'}. Submit anyway?`)) return;
    setSubmitting(true);
    try {
      const payload = questions.map((q) => {
        const raw = answers[q.index];
        if (q.questionType === 'MCQ') return { index: q.index, answer: Array.isArray(raw) ? raw : [] };
        if (q.questionType === 'NAT') {
          if (raw === '' || raw === undefined || raw === null) return { index: q.index, answer: null };
          const n = Number(raw);
          return { index: q.index, answer: Number.isFinite(n) ? n : null };
        }
        return { index: q.index, answer: typeof raw === 'string' ? raw : null };
      });
      const { data } = await attemptsApi.submit(testId, payload);
      toast.success(data.message || 'Test submitted.');
      navigate(`/results/${data.data.result.id}`, { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not submit your test.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="card grid place-items-center p-16"><div className="flex items-center gap-3 text-ink-muted"><Spinner /> Loading test…</div></div>;
  }
  if (!test) {
    return (
      <div className="card p-8 text-center">
        <AlertCircle className="mx-auto text-rust-600" size={28} />
        <h2 className="mt-3 font-display text-2xl font-bold">Test not found</h2>
        <p className="mt-2 text-sm text-ink-muted">This test may have been removed or you may not have access.</p>
        <Link to="/dashboard" className="btn-primary mt-6">Back to dashboard</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"><ArrowLeft size={15} /> Dashboard</Link>
          <h1 className="mt-3 font-display text-4xl font-bold text-ink">{test.testName}</h1>
          <p className="mt-2 text-sm text-ink-muted">{test.questionCount} questions · {test.totalMarks} marks · Answer keys are revealed after submission.</p>
        </div>
        <div className="card-soft px-4 py-3 text-sm">
          <div className="font-mono text-[10px] uppercase tracking-[.14em] text-ink-faint">Answered</div>
          <div className="mt-1 font-display text-2xl font-bold text-ink">{answeredCount}<span className="text-ink-muted">/{questions.length}</span></div>
        </div>
      </div>

      <div className="space-y-5">
        {questions.map((q, i) => (
          <div key={q.index} className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-olive-700">Q{i + 1}</span>
              <TypeBadge type={q.questionType} />
              {q.questionType === 'NAT' && q.unit ? <span className="text-xs text-ink-muted">Unit: {q.unit}</span> : null}
            </div>
            <p className="mt-3 text-base font-medium leading-relaxed text-ink">{q.question}</p>

            {q.questionType === 'NAT' ? (
              <div className="mt-4 max-w-xs">
                <input
                  type="number"
                  step="any"
                  className="input"
                  placeholder="Enter a numerical answer"
                  value={answers[q.index] ?? ''}
                  onChange={(e) => setAnswer(q.index, e.target.value)}
                />
                {q.tolerance ? <p className="mt-2 text-xs text-ink-muted">Tolerance: ±{q.tolerance}</p> : null}
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {q.options?.map((opt) => {
                  const selected = q.questionType === 'MCQ'
                    ? Array.isArray(answers[q.index]) && answers[q.index].includes(opt.id)
                    : answers[q.index] === opt.id;
                  return (
                    <label key={opt.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3 transition ${selected ? 'border-olive-600 bg-olive-50' : 'border-paper-400 bg-paper-50 hover:bg-paper-100'}`}>
                      <input
                        type={q.questionType === 'MCQ' ? 'checkbox' : 'radio'}
                        name={`q-${q.index}`}
                        checked={selected}
                        onChange={() => q.questionType === 'MCQ' ? toggleMcq(q.index, opt.id) : setAnswer(q.index, opt.id)}
                        className="mt-1 accent-[#4A5D3A]"
                      />
                      <span className="text-sm text-ink"><span className="mr-2 font-mono font-semibold text-olive-700">{opt.id}.</span>{opt.text}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-muted">Submitting is final for this test. You can review explanations after submission.</p>
        <button onClick={submit} disabled={submitting} className="btn-primary">
          {submitting ? <Spinner size={16} /> : <Send size={16} />} {submitting ? 'Submitting…' : 'Submit test'}
        </button>
      </div>
    </div>
  );
}
