import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { UserPlus } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import FormField from '../components/FormField';
import { Spinner } from '../components/Spinner';
import { authApi, getErrorMessage } from '../services/api';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', currentClass: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(form.password)) next.password = 'Use at least 8 characters with upper, lower, number, and symbol.';
    if (!form.currentClass.trim()) next.currentClass = 'Enter your class or academic level.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await authApi.register(form);
      toast.success('Account created. Please verify your email.');
      navigate(`/verify-email?email=${encodeURIComponent(form.email.trim().toLowerCase())}`, { replace: true });
    } catch (error) {
      const details = error?.response?.data?.details;
      if (Array.isArray(details)) {
        const mapped = {};
        details.forEach((d) => { if (d.field) mapped[d.field] = d.message; });
        setErrors(mapped);
      }
      toast.error(getErrorMessage(error, 'Could not create your account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start turning study notes into practice tests.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Full name" htmlFor="name" error={errors.name}>
          <input id="name" name="name" className="input" autoComplete="name" value={form.name} onChange={onChange} />
        </FormField>
        <FormField label="Email address" htmlFor="email" error={errors.email}>
          <input id="email" name="email" type="email" className="input" autoComplete="email" value={form.email} onChange={onChange} />
        </FormField>
        <FormField label="Password" htmlFor="password" error={errors.password} hint="8+ chars, upper/lowercase, number, and symbol.">
          <input id="password" name="password" type="password" className="input" autoComplete="new-password" value={form.password} onChange={onChange} />
        </FormField>
        <FormField label="Class / academic level" htmlFor="currentClass" error={errors.currentClass}>
          <input id="currentClass" name="currentClass" className="input" placeholder="e.g. Class 12, BSc Year 1" value={form.currentClass} onChange={onChange} />
        </FormField>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? <Spinner size={16} /> : <UserPlus size={16} />} Create account
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account? <Link to="/login" className="link">Log in</Link>
      </p>
    </AuthLayout>
  );
}
