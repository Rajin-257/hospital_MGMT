import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Alert, Button, Field, Input, Modal, PageShell, Panel, Table } from '../../components/ui';

const empty = {
  hospitalName: '',
  username: '',
  password: '',
  confirmPassword: '',
  email: '',
  mobile: '',
};

export default function Hospitals() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  async function load() {
    const res = await api.get('/admin/hospitals');
    setItems(res.data);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setFormError('');
    setLoading(true);
    try {
      await api.post('/admin/hospitals', form);
      setForm(empty);
      setCreateOpen(false);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell
      title="Medical Centers"
      subtitle="Create and manage hospital accounts"
      actions={
        <Button variant="brand" onClick={() => { setFormError(''); setForm(empty); setCreateOpen(true); }}>
          Create hospital
        </Button>
      }
    >
      {error ? <Alert>{error}</Alert> : null}
      <Panel flush>
        <div className="px-3 py-2 md:px-4">
          <Table
            columns={[
              { key: 'name', label: 'Name' },
              { key: 'username', label: 'Username' },
              { key: 'email', label: 'Email' },
              { key: 'workersCount', label: 'Workers' },
              { key: 'reportsCount', label: 'Reports' },
              {
                key: 'actions',
                label: '',
                render: (r) => (
                  <button
                    type="button"
                    className="font-semibold text-[var(--color-brand)]"
                    onClick={() => setViewItem(r)}
                  >
                    View
                  </button>
                ),
              },
            ]}
            rows={items}
          />
        </div>
      </Panel>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create hospital"
        subtitle="New medical center login account"
      >
        <form className="space-y-4" onSubmit={onSubmit}>
          {formError ? <Alert>{formError}</Alert> : null}
          {[
            ['hospitalName', 'Hospital Name'],
            ['username', 'Username'],
            ['email', 'Email'],
            ['mobile', 'Mobile Number'],
            ['password', 'Password', 'password'],
            ['confirmPassword', 'Confirm Password', 'password'],
          ].map(([key, label, type = 'text']) => (
            <Field key={key} label={label}>
              <Input
                type={type}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                required
              />
            </Field>
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" disabled={loading}>
              {loading ? 'Creating…' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem?.name || 'Hospital'}
        subtitle="Hospital details"
      >
        {viewItem ? (
          <dl className="space-y-3 text-sm">
            {[
              ['Username', viewItem.username],
              ['Email', viewItem.email || '—'],
              ['Mobile', viewItem.mobile || '—'],
              ['Workers', viewItem.workersCount],
              ['Reports', viewItem.reportsCount],
              ['Status', viewItem.status],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-b border-[var(--color-line)] pb-2">
                <dt className="text-[var(--color-mute)]">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </Modal>
    </PageShell>
  );
}
