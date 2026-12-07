import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper-100">
        <div className="card px-8 py-6 text-center">
          <div className="font-mono text-xs uppercase tracking-[.2em] text-olive-700">Loading</div>
          <div className="mt-2 font-display text-2xl text-ink">Preparing your desk…</div>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!user.isEmailVerified) return <Navigate to={`/verify-email?email=${encodeURIComponent(user.email)}`} replace />;
  return children;
}
