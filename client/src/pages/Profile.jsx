import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Save, UserRound } from 'lucide-react';
import FormField from '../components/FormField';
import { Spinner } from '../components/Spinner';
import { usersApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';

export default function Profile() {
  const { user, setUser, refreshUser } = useAuth();
  const [form, setForm] = useState({ name: '', currentClass: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await usersApi.profile();
        const profile = data.data.user;
        setForm({ name: profile.name || '', currentClass: profile.currentClass || '' });
        setUser((prev) => ({ ...prev, ...profile }));
      } catch (error) {
        toast.error(getErrorMessage(error, 'Could not load profile.'));
      } finally {
        setLoading(false);
      }
    })();
  }, [setUser]);

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return toast.error('Name must be at least 2 characters.');
    if (!form.currentClass.trim()) return toast.error('Academic level is required.');
    setSaving(true);
    try {
      const { data } = await usersApi.updateProfile({ name: form.name.trim(), currentClass: form.currentClass.trim() });
      setUser((prev) => ({ ...prev, ...data.data.user }));
      await refreshUser();
      toast.success(data.message || 'Profile updated.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="card grid place-items-center p-16"><div className="flex items-center gap-3 text-ink-muted"><Spinner /> Loading profile…</div></div>;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <div className="eyebrow">Profile & settings</div>
        <h1 className="mt-2 font-display text-4xl font-bold text-ink">Your account</h1>
        <p className="mt-2 text-sm text-ink-muted">Manage the details attached to your NoteIQ workspace.</p>
      </div>

      <div className="card p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-4 border-b border-paper-300 pb-6">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-olive-600 text-xl font-bold text-paper-50">
            {user?.name?.charAt(0)?.toUpperCase() || <UserRound size={22} />}
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-ink">{user?.name}</div>
            <div className="text-sm text-ink-muted">{user?.email}</div>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <FormField label="Full name" htmlFor="name">
            <input id="name" className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </FormField>
          <FormField label="Class / academic level" htmlFor="currentClass">
            <input id="currentClass" className="input" value={form.currentClass} onChange={(e) => setForm((f) => ({ ...f, currentClass: e.target.value }))} />
          </FormField>
          <FormField label="Email address" hint="Email changes are not available in this version.">
            <input className="input bg-paper-200/60 text-ink-muted" value={user?.email || ''} disabled readOnly />
          </FormField>
          <div className="flex items-center justify-between border-t border-paper-300 pt-5">
            <p className="text-xs text-ink-muted">Member since {formatDate(user?.createdAt)}</p>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Spinner size={16} /> : <Save size={16} />} Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
