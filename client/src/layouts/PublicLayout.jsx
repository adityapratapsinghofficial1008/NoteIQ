import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isHome = pathname === '/';
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b-2 border-paper-400 bg-paper-100/90 backdrop-blur">
        <div className="container-shell flex h-[76px] items-center justify-between gap-4">
          <Logo />
          {user ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {isHome && <a href="#how-it-works" className="btn-ghost hidden md:inline-flex">How it works</a>}
              <Link to="/dashboard" className="btn-primary px-4 py-2.5">Go to dashboard <ArrowRight size={16} /></Link>
            </div>
          ) : isHome ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <a href="#how-it-works" className="btn-ghost hidden md:inline-flex">How it works</a>
              <Link to="/login" className="btn-secondary px-4 py-2.5">Log in</Link>
              <Link to="/register" className="btn-primary px-4 py-2.5">Get started <ArrowRight size={16} /></Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/" className="btn-ghost">Home</Link>
              <Link to="/login" className="btn-secondary px-4 py-2.5">Log in</Link>
            </div>
          )}
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t-2 border-paper-400 bg-paper-200/60">
        <div className="container-shell flex flex-col gap-3 py-8 sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <p className="text-sm text-ink-muted">Built for focused study. © {new Date().getFullYear()} NoteIQ.</p>
          <p className="font-mono text-[11px] uppercase tracking-[.12em] text-olive-700">Notes stay in your account</p>
        </div>
      </footer>
    </div>
  );
}
