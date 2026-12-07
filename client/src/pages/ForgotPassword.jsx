import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import FormField from '../components/FormField';
import { Spinner } from '../components/Spinner';
import { authApi, getErrorMessage } from '../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authApi.forgotPassword(email);
      setSent(true);
      toast.success(data.message || 'If that account exists, a reset link has been sent.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not send reset email.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Reset your password" subtitle="We’ll email you a secure, single-use reset link.">
      {sent ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-olive-600/20 bg-success-50 p-4 text-sm text-success-600">
            If an account exists for <span className="font-semibold">{email}</span>, a password reset link has been sent.
          </div>
          <Link to="/login" className="btn-primary w-full">Back to login</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <FormField label="Email address" htmlFor="email">
            <input id="email" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </FormField>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Spinner size={16} /> : <Send size={16} />} Send reset link
          </button>
          <p className="text-center text-sm"><Link to="/login" className="link">Back to login</Link></p>
        </form>
      )}
    </AuthLayout>
  );
}
