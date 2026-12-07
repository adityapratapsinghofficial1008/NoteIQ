import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, PlusSquare, History, UserRound, LogOut, Menu, X, BookOpenCheck } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/create', label: 'Create test', icon: PlusSquare },
  { to: '/history', label: 'Test history', icon: History },
  { to: '/profile', label: 'Profile & settings', icon: UserRound },
];

function SidebarContent({ onNavigate, user, onLogout }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 py-7"><Logo /></div>
      <nav className="flex-1 space-y-1 px-3">
        <p className="px-3 pb-2 font-mono text-[10px] uppercase tracking-[.16em] text-ink-faint">Workspace</p>
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-olive-600 text-paper-50 shadow-card' : 'text-ink-soft hover:bg-paper-200 hover:text-ink'}`}
          >
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-4 pb-5">
        <div className="mb-4 rounded-2xl border-2 border-paper-400 bg-paper-200 p-4">
          <BookOpenCheck size={18} className="text-olive-700" />
          <p className="mt-2 text-sm font-bold text-ink">Ready for revision?</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">Turn one chapter into a focused practice set.</p>
          <NavLink to="/create" onClick={onNavigate} className="mt-3 inline-flex text-xs font-bold text-rust-600 hover:underline">Create a test →</NavLink>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-paper-400 bg-paper-100 p-2.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-olive-600 text-sm font-bold text-paper-50">
            {user?.name?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-ink">{user?.name}</p>
            <p className="truncate text-[11px] text-ink-muted">{user?.currentClass}</p>
          </div>
          <button onClick={onLogout} title="Log out" className="rounded-lg p-2 text-ink-muted transition hover:bg-danger-50 hover:text-danger-600">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-[268px] shrink-0 border-r-2 border-paper-400 bg-paper-50 lg:block">
        <SidebarContent user={user} onLogout={handleLogout} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] border-r-2 border-paper-400 bg-paper-50 shadow-soft">
            <button onClick={() => setMenuOpen(false)} className="absolute right-4 top-4 rounded-lg p-2 text-ink-muted hover:bg-paper-200" aria-label="Close menu"><X size={18} /></button>
            <SidebarContent user={user} onLogout={handleLogout} onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b-2 border-paper-400 bg-paper-100/90 px-4 backdrop-blur sm:px-7 lg:hidden">
          <button onClick={() => setMenuOpen(true)} className="rounded-xl p-2 text-ink hover:bg-paper-200" aria-label="Open menu"><Menu size={21} /></button>
          <Logo />
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-olive-600 text-sm font-bold text-paper-50">{user?.name?.charAt(0)?.toUpperCase() || 'S'}</div>
        </header>
        <main className="mx-auto w-full max-w-[1180px] px-4 py-7 sm:px-7 sm:py-10"><Outlet /></main>
        <footer className="mx-auto max-w-[1180px] px-4 pb-8 font-mono text-[11px] uppercase tracking-[.12em] text-ink-faint sm:px-7">NoteIQ · Learn from what you already know</footer>
      </div>
    </div>
  );
}
