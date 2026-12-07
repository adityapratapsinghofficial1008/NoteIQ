import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-paper-100 px-4 py-16">
      <div className="card w-full max-w-lg p-10 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border-2 border-paper-400 bg-paper-200 text-olive-700">
          <Compass size={28} />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-[.18em] text-rust-600">Error 404</p>
        <h1 className="mt-3 font-display text-4xl font-bold text-ink">This page does not exist</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          The link may be broken, or the page may have been moved. Check the address or go back to a known page.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">
            <Home size={16} /> Go to home
          </Link>
          <Link to="/dashboard" className="btn-secondary">Open dashboard</Link>
        </div>
      </div>
    </div>
  );
}
