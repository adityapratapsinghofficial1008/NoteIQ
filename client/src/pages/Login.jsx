import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { LogIn } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import FormField from '../components/FormField';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form);
      toast.success('Welcome back.');
      navigate(from, { replace: true });
    } catch (error) {
      const details = error?.response?.data?.details;
      if (details?.verificationRequired) {
        toast.error('Please verify your email before logging in.');
        navigate(`/verify-email?email=${encodeURIComponent(details.email || form.email)}`);
        return;
      }
      toast.error(getErrorMessage(error, 'Could not log you in.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue your practice.">
      <form onSubmit={submit} className="space-y-4">
        <FormField label="Email address" htmlFor="email">
          <input id="email" name="email" type="email" className="input" autoComplete="email" value={form.email} onChange={onChange} required />
        </FormField>
        <FormField label="Password" htmlFor="password">
          <input id="password" name="password" type="password" className="input" autoComplete="current-password" value={form.password} onChange={onChange} required />
        </FormField>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-semibold text-olive-700 hover:text-rust-600">Forgot password?</Link>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? <Spinner size={16} /> : <LogIn size={16} />} Log in
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        New here? <Link to="/register" className="link">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
