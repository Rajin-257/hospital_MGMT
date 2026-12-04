import { useState } from 'react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Alert, Button, Field, Input, Modal, PageShell, Panel } from '../components/ui';

export default function Account() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/change-password', form);
      setMessage('Password changed successfully');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell title="Account" subtitle="Profile and security">
      {message ? <Alert tone="success">{message}</Alert> : null}
      <Panel className="max-w-lg space-y-4">
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4 border-b border-[var(--color-line)] pb-2">
            <dt className="text-[var(--color-mute)]">Username</dt>
            <dd className="font-medium">{user?.username}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[var(--color-line)] pb-2">
            <dt className="text-[var(--color-mute)]">Role</dt>
            <dd className="font-medium capitalize">
              {String(user?.role || '')
                .toLowerCase()
                .replaceAll('_', ' ')}
            </dd>
          </div>
        </dl>
        <Button
          variant="brand"
          onClick={() => {
            setError('');
            setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setOpen(true);
          }}
        >
          Change password
        </Button>
      </Panel>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Change password"
        subtitle="Update your sign-in credentials"
      >
        <form className="space-y-4" onSubmit={onSubmit}>
          {error ? <Alert>{error}</Alert> : null}
          <Field label="Current Password">
            <Input
              type="password"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              required
            />
          </Field>
          <Field label="New Password">
            <Input
              type="password"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              required
            />
          </Field>
          <Field label="Confirm Password">
            <Input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              required
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" disabled={loading}>
              {loading ? 'Saving…' : 'Save password'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
