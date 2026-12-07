import { Link } from 'react-router-dom';
import { BookOpenCheck } from 'lucide-react';

export default function Logo({ light = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5">
      <span className={`grid h-10 w-10 place-items-center rounded-xl border-2 ${light ? 'border-paper-200 bg-paper-100/10 text-paper-50' : 'border-paper-400 bg-olive-600 text-paper-50'} shadow-card`}>
        <BookOpenCheck size={19} />
      </span>
      <div className="leading-none">
        <div className={`font-display text-2xl font-bold tracking-tight ${light ? 'text-paper-50' : 'text-ink'}`}>
          Note<span className={light ? 'text-gold-100' : 'text-rust-600'}>IQ</span>
        </div>
        <div className={`mt-1 font-mono text-[10px] uppercase tracking-[.2em] ${light ? 'text-paper-200' : 'text-ink-muted'}`}>Study Archive</div>
      </div>
    </Link>
  );
}
