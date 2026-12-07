import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Trophy, Target, BarChart3, PlusSquare, ArrowRight, Clock3 } from 'lucide-react';
import { toast } from 'sonner';
import { usersApi, getErrorMessage } from '../services/api';
import { SkeletonCard } from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import TypeBadge from '../components/TypeBadge';
import Reveal from '../components/Reveal';
import { formatDate, gradeTone } from '../utils/format';

function Stat({ icon: Icon, label, value, detail }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <div className="grid h-11 w-11 place-items-center rounded-xl border-2 border-paper-400 bg-paper-200 text-olive-700"><Icon size={20} /></div>
        <span className="font-mono text-[10px] uppercase tracking-[.14em] text-ink-faint">{label}</span>
      </div>
      <div className="mt-4 font-display text-3xl font-bold text-ink">{value}</div>
      <div className="mt-1 text-xs text-ink-muted">{detail}</div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await usersApi.dashboard();
        setData(res.data.data);
      } catch (error) {
        toast.error(getErrorMessage(error, 'Could not load dashboard.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-retro bg-paper-200/70" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
        <div className="h-64 animate-pulse rounded-retro bg-paper-200/70" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentTests = data?.recentTests || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="eyebrow">Dashboard</div>
          <h1 className="mt-2 font-display text-4xl font-bold text-ink">Your study desk</h1>
          <p className="mt-2 text-sm text-ink-muted">A quick look at your tests, scores, and recent work.</p>
        </div>
        <Link to="/create" className="btn-primary"><PlusSquare size={16} /> Create new test</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          <Stat key="created" icon={BookOpen} label="Tests created" value={stats.totalTestsCreated ?? 0} detail="Documents turned into practice" />,
          <Stat key="attempted" icon={ClipboardIcon} label="Attempted" value={stats.totalTestsAttempted ?? 0} detail="Tests you’ve submitted" />,
          <Stat key="average" icon={BarChart3} label="Average score" value={`${stats.averageScore ?? 0}%`} detail="Across submitted attempts" />,
          <Stat key="best" icon={Trophy} label="Best score" value={`${stats.bestScore ?? 0}%`} detail="Your highest result" />,
        ].map((node, i) => <Reveal key={node.key} delay={i * 70}>{node}</Reveal>)}
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-ink">Recent tests</h2>
          <Link to="/history" className="text-sm font-semibold text-olive-700 hover:text-rust-600">View history →</Link>
        </div>
        {recentTests.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No tests yet"
            description="Upload a document and generate your first practice test. Your recent work will appear here."
            action={<Link to="/create" className="btn-primary"><PlusSquare size={16} /> Create a test</Link>}
          />
        ) : (
          <div className="grid gap-4">
            {recentTests.map((test, i) => (
              <Reveal key={test.id} delay={i * 70}>
              <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-display text-xl font-bold text-ink">{test.testName}</h3>
                    {test.attempt ? (
                      <span className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${gradeTone(test.attempt.grade)}`}>{test.attempt.grade} · {test.attempt.percentage}%</span>
                    ) : (
                      <span className="badge">Not attempted</span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1"><Clock3 size={13} /> {formatDate(test.createdAt)}</span>
                    <span>{test.questionCount} questions</span>
                    <span className="flex flex-wrap gap-1">{(test.selectedQuestionTypes || []).map((t) => <TypeBadge key={t} type={t} />)}</span>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  {test.attempt ? (
                    <Link to={`/results/${test.attempt.id}`} className="btn-secondary px-4 py-2.5">View result <ArrowRight size={15} /></Link>
                  ) : (
                    <Link to={`/tests/${test.id}/attempt`} className="btn-primary px-4 py-2.5">Attempt <ArrowRight size={15} /></Link>
                  )}
                </div>
              </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ClipboardIcon(props) {
  return <ClipboardCheckIcon {...props} />;
}
function ClipboardCheckIcon({ size = 20, ...props }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="m9 14 2 2 4-4" />
    </svg>
  );
}
