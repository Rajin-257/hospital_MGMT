import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Alert, Button, Field, Input, Modal, PageShell, Panel, Table } from '../../components/ui';

const empty = {
  name: '',
  username: '',
  password: '',
  confirmPassword: '',
  email: '',
  mobile: '',
};

export default function Agencies() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  async function load() {
    const res = await api.get('/admin/agencies');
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
      await api.post('/admin/agencies', form);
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
      title="Agencies"
      subtitle="Create agency monitoring accounts"
      actions={
        <Button variant="brand" onClick={() => { setFormError(''); setForm(empty); setCreateOpen(true); }}>
          Create agency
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
              { key: 'workersCount', label: 'Workers' },
              { key: 'status', label: 'Status' },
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
        title="Create agency"
        subtitle="New monitoring account"
      >
        <form className="space-y-4" onSubmit={onSubmit}>
          {formError ? <Alert>{formError}</Alert> : null}
          <Field label="Agency Name">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label="Username">
            <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
          </Field>
          <Field label="Email (optional)">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Mobile (optional)">
            <Input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
          </Field>
          <Field label="Password">
            <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </Field>
          <Field label="Confirm Password">
            <Input type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required />
          </Field>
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
        title={viewItem?.name || 'Agency'}
        subtitle="Agency details"
      >
        {viewItem ? (
          <dl className="space-y-3 text-sm">
            {[
              ['Username', viewItem.username],
              ['Workers', viewItem.workersCount],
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
