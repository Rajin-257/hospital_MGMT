import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/dates';
import {
  Alert,
  Button,
  Field,
  Input,
  Modal,
  PageShell,
  Panel,
  Table,
} from '../../components/ui';

const empty = {
  name: '',
  username: '',
  password: '',
  confirmPassword: '',
  email: '',
  mobile: '',
};

export default function HospitalAgencies() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [filters, setFilters] = useState({
    name: '',
    dateFrom: '',
    dateTo: '',
  });
  const [nameInput, setNameInput] = useState('');
  const [emptyMessage, setEmptyMessage] = useState('No report found');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [toast, setToast] = useState('');

  async function load(next = filters) {
    const params = new URLSearchParams();
    if (next.name) params.set('name', next.name);
    if (next.dateFrom) params.set('dateFrom', next.dateFrom);
    if (next.dateTo) params.set('dateTo', next.dateTo);
    const res = await api.get(`/hospital/agencies?${params.toString()}`);
    const payload = res.data;
    const list = Array.isArray(payload) ? payload : payload.items || [];
    setItems(list);
    setEmptyMessage(
      (!Array.isArray(payload) && payload.emptyMessage) ||
        (list.length === 0 ? 'No report found' : null) ||
        'No report found'
    );
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setFormError('');
    setLoading(true);
    try {
      await api.post('/hospital/agencies', form);
      setForm(empty);
      setCreateOpen(false);
      setToast('Agency created — they can log in to view their workers’ reports');
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function onSearch(e) {
    e.preventDefault();
    const next = { ...filters, name: nameInput.trim() };
    setFilters(next);
    load(next).catch((err) => setError(err.message));
  }

  function onClear() {
    const next = { name: '', dateFrom: '', dateTo: '' };
    setNameInput('');
    setFilters(next);
    load(next).catch((err) => setError(err.message));
  }

  return (
    <PageShell
      title="Agencies"
      subtitle="Create agencies, then assign them when registering workers"
      actions={
        <Button
          variant="brand"
          onClick={() => {
            setFormError('');
            setForm(empty);
            setCreateOpen(true);
          }}
        >
          Create agency
        </Button>
      }
    >
      {error ? <Alert>{error}</Alert> : null}
      {toast ? <Alert tone="success">{toast}</Alert> : null}

      <Panel>
        <form className="mb-4 grid gap-3 md:grid-cols-[1fr_auto_auto]" onSubmit={onSearch}>
          <Field label="Name">
            <Input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Search by agency name"
            />
          </Field>
          <div className="flex items-end gap-2">
            <Button type="submit" variant="brand">
              Search
            </Button>
            <Button type="button" variant="secondary" onClick={onClear}>
              Clear
            </Button>
          </div>
        </form>

        <form
          className="mb-5 grid gap-3 md:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            const next = { ...filters, name: nameInput.trim() };
            setFilters(next);
            load(next).catch((err) => setError(err.message));
          }}
        >
          <Field label="From Date">
            <Input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
            />
          </Field>
          <Field label="To Date">
            <Input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
            />
          </Field>
          <div className="flex items-end">
            <Button type="submit" variant="brand" className="w-full">
              Filter
            </Button>
          </div>
        </form>

        <Table
          columns={[
            { key: 'name', label: 'Name' },
            { key: 'username', label: 'Login' },
            { key: 'workersCount', label: 'Workers' },
            { key: 'status', label: 'Status' },
            {
              key: 'createdAt',
              label: 'Created',
              render: (r) => formatDate(r.createdAt),
            },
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
          empty={emptyMessage}
        />
      </Panel>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create agency"
        subtitle="Agency login for monitoring their workers’ reports"
      >
        <form className="space-y-4" onSubmit={onSubmit}>
          {formError ? <Alert>{formError}</Alert> : null}
          <Field label="Agency Name">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </Field>
          <Field label="Username">
            <Input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
            />
          </Field>
          <Field label="Email (optional)">
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <Field label="Mobile (optional)">
            <Input
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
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
              ['Created', formatDate(viewItem.createdAt)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 border-b border-[var(--color-line)] pb-2"
              >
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
