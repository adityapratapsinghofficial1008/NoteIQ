import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { MailCheck, RefreshCw } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { Spinner } from '../components/Spinner';
import { authApi, getErrorMessage } from '../services/api';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const email = params.get('email') || '';
  const [status, setStatus] = useState(token ? 'verifying' : 'idle');
  const [resending, setResending] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (!token || ran.current) return;
    ran.current = true;
    (async () => {
      try {
        await authApi.verifyEmail(token);
        setStatus('success');
      } catch (error) {
        setStatus('error');
        toast.error(getErrorMessage(error, 'This verification link is invalid or expired.'));
      }
    })();
  }, [token]);

  const resend = async () => {
    if (!email) return toast.error('Open this page from registration or login to resend verification.');
    setResending(true);
    try {
      const { data } = await authApi.resendVerification(email);
      toast.success(data.message || 'Verification email sent.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not resend verification email.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title={status === 'success' ? 'Email verified' : 'Verify your email'}
      subtitle={status === 'success' ? 'Your account is ready.' : 'We sent a verification link to your inbox.'}
    >
      <div className="space-y-5 text-sm text-ink-soft">
        {status === 'verifying' && (
          <div className="card-soft flex items-center gap-3 p-4"><Spinner size={18} /><span>Verifying your email…</span></div>
        )}
        {status === 'success' && (
          <div className="rounded-2xl border border-olive-600/20 bg-success-50 p-4 text-success-600">
            <div className="flex items-center gap-2 font-semibold"><MailCheck size={18} /> Email verified successfully.</div>
            <p className="mt-2 text-sm">You can now log in and start creating practice tests.</p>
          </div>
        )}
        {status === 'error' && (
          <div className="rounded-2xl border border-danger-600/20 bg-danger-50 p-4 text-danger-600">
            This verification link is invalid, expired, or already used. Request a new one if needed.
          </div>
        )}
        {status === 'idle' && (
          <div className="card-soft p-4">
            <p>Check <span className="font-semibold text-ink">{email || 'your inbox'}</span> for a verification link. It expires in 24 hours.</p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <Link to="/login" className="btn-primary w-full">Go to login</Link>
          {status !== 'success' && (
            <button type="button" onClick={resend} disabled={resending || !email} className="btn-secondary w-full">
              {resending ? <Spinner size={16} /> : <RefreshCw size={16} />} Resend verification email
            </button>
          )}
        </div>
        {!email && status !== 'success' && <p className="text-xs text-ink-muted">Tip: come here after registering or a failed login so we know which email to resend to.</p>}
      </div>
    </AuthLayout>
  );
}
