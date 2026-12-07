import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { History as HistoryIcon, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { attemptsApi, getErrorMessage } from '../services/api';
import EmptyState from '../components/EmptyState';
import { Spinner } from '../components/Spinner';
import { formatDateTime, gradeTone } from '../utils/format';
import Reveal from '../components/Reveal';

export default function History() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const { data } = await attemptsApi.list({ page, limit: 10 });
        if (!active) return;
        setItems(data.data.items || []);
        setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (error) {
        toast.error(getErrorMessage(error, 'Could not load history.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [page]);

  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">History</div>
        <h1 className="mt-2 font-display text-4xl font-bold text-ink">Test history</h1>
        <p className="mt-2 text-sm text-ink-muted">Every submitted test, with scores and grades.</p>
      </div>

      {loading ? (
        <div className="card grid place-items-center p-16"><div className="flex items-center gap-3 text-ink-muted"><Spinner /> Loading history…</div></div>
      ) : items.length === 0 ? (
        <EmptyState icon={HistoryIcon} title="No attempts yet" description="When you submit a test, your results will appear here." action={<Link to="/create" className="btn-primary">Create a test</Link>} />
      ) : (
        <>
          <div className="grid gap-4">
            {items.map((item, i) => (
              <Reveal key={item.id} delay={Math.min(i, 6) * 60}>
              <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-display text-xl font-bold text-ink">{item.testName}</h3>
                    <span className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${gradeTone(item.grade)}`}>{item.grade}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                    <span>{formatDateTime(item.submittedAt)}</span>
                    <span>{item.obtainedMarks}/{item.totalMarks} marks</span>
                    <span>{item.percentage}%</span>
                    <span>{item.correctAnswersCount} correct · {item.incorrectAnswersCount} incorrect · {item.unansweredCount} unanswered</span>
                  </div>
                </div>
                <Link to={`/results/${item.id}`} className="btn-secondary shrink-0 px-4 py-2.5">View result <ArrowRight size={15} /></Link>
              </div>
              </Reveal>
            ))}
          </div>
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="btn-secondary px-3 py-2"><ChevronLeft size={16} /></button>
              <span className="font-mono text-xs text-ink-muted">Page {pagination.page} of {pagination.totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))} disabled={page >= pagination.totalPages} className="btn-secondary px-3 py-2"><ChevronRight size={16} /></button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
