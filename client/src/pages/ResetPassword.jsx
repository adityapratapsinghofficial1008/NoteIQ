import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import FormField from '../components/FormField';
import { Spinner } from '../components/Spinner';
import { authApi, getErrorMessage } from '../services/api';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return toast.error('This reset link is missing or invalid.');
    if (password !== confirm) return toast.error('Passwords do not match.');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(password)) {
      return toast.error('Use at least 8 characters with upper, lower, number, and symbol.');
    }
    setLoading(true);
    try {
      const { data } = await authApi.resetPassword({ token, password });
      toast.success(data.message || 'Password reset. Please log in.');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not reset password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Choose a new password" subtitle="Your new password will replace the old one and sign out other sessions.">
      {!token ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-danger-600/20 bg-danger-50 p-4 text-sm text-danger-600">This reset link is missing or invalid.</div>
          <Link to="/forgot-password" className="btn-primary w-full">Request a new link</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <FormField label="New password" htmlFor="password" hint="8+ chars, upper/lowercase, number, and symbol.">
            <input id="password" type="password" className="input" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </FormField>
          <FormField label="Confirm new password" htmlFor="confirm">
            <input id="confirm" type="password" className="input" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </FormField>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Spinner size={16} /> : <KeyRound size={16} />} Reset password
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
