import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { formatDate, formatDateTime, todayInputValue } from '../../lib/dates';
import {
  Alert,
  Button,
  Field,
  Input,
  Modal,
  PageShell,
  Panel,
  Select,
  StatusBadge,
  Table,
  Textarea,
} from '../../components/ui';

const emptyForm = {
  name: '',
  passportNumber: '',
  agencyId: '',
  entryDate: todayInputValue(),
};

function statusLabel(status) {
  if (status === 'FAILED_UP') return 'Held Up';
  return status;
}

function attendLabel(attend) {
  if (attend === 'YES') return 'Yes';
  if (attend === 'NO') return 'No';
  return 'Pending';
}

export default function Workers() {
  const [items, setItems] = useState([]);
  const [agencies, setAgencies] = useState([]);
  const [filters, setFilters] = useState({
    agencyId: '',
    dateFrom: '',
    dateTo: '',
    status: '',
    passport: '',
  });
  const [passportInput, setPassportInput] = useState('');
  const [emptyMessage, setEmptyMessage] = useState('No worker found');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewWorker, setViewWorker] = useState(null);
  const [attendWorker, setAttendWorker] = useState(null);
  const [attendValue, setAttendValue] = useState('PENDING');
  const [attendLoading, setAttendLoading] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [details, setDetails] = useState('');
  const [status, setStatus] = useState('PENDING');
  const [file, setFile] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [toast, setToast] = useState('');

  async function load(nextFilters = filters) {
    const params = new URLSearchParams();
    if (nextFilters.agencyId) params.set('agencyId', nextFilters.agencyId);
    if (nextFilters.dateFrom) params.set('dateFrom', nextFilters.dateFrom);
    if (nextFilters.dateTo) params.set('dateTo', nextFilters.dateTo);
    if (nextFilters.status) params.set('status', nextFilters.status);
    if (nextFilters.passport) params.set('passport', nextFilters.passport);
    params.set('pageSize', '200');
    const res = await api.get(`/hospital/workers?${params.toString()}`);
    setItems(res.data.items || []);
    setEmptyMessage(res.data.emptyMessage || 'No worker found');
  }

  async function loadAgencies() {
    const agencyRes = await api.get('/hospital/workers/agencies');
    setAgencies(Array.isArray(agencyRes.data) ? agencyRes.data : []);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
    loadAgencies().catch((err) => setError(err.message));
  }, []);

  async function openWorker(id) {
    try {
      const res = await api.get(`/hospital/workers/${id}`);
      setViewWorker(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function onRegister(e) {
    e.preventDefault();
    setFormError('');
    setLoading(true);
    try {
      await api.post('/hospital/workers', form);
      setForm({ ...emptyForm, entryDate: todayInputValue() });
      setCreateOpen(false);
      setToast('Worker registered');
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function onAttendSave(e) {
    e.preventDefault();
    if (!attendWorker) return;
    setAttendLoading(true);
    try {
      await api.patch(`/hospital/workers/${attendWorker.id}/attend`, {
        attend: attendValue,
      });
      setAttendWorker(null);
      setToast('Attend updated');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setAttendLoading(false);
    }
  }

  async function onUpload(e) {
    e.preventDefault();
    if (!file || !viewWorker) {
      setUploadError('Please select a PDF file');
      return;
    }
    setUploadError('');
    setUploadLoading(true);
    try {
      const fd = new FormData();
      fd.append('report', file);
      fd.append('details', details);
      fd.append('status', status);
      await api.upload(`/hospital/workers/${viewWorker.id}/reports`, fd);
      setDetails('');
      setStatus('PENDING');
      setFile(null);
      setUploadOpen(false);
      setToast('Report Uploaded');
      await openWorker(viewWorker.id);
      await load();
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploadLoading(false);
    }
  }

  return (
    <PageShell
      title="Workers"
      subtitle="Register and manage workers"
      actions={
        <Button
          variant="brand"
          onClick={() => {
            setFormError('');
            setForm({ ...emptyForm, entryDate: todayInputValue() });
            loadAgencies().catch((err) => setFormError(err.message));
            setCreateOpen(true);
          }}
        >
          Register worker
        </Button>
      }
    >
      {error ? <Alert>{error}</Alert> : null}
      {toast ? <Alert tone="success">{toast}</Alert> : null}

      <Panel>
        <form
          className="mb-4 grid gap-3 md:grid-cols-[1fr_auto_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            const next = { ...filters, passport: passportInput.trim() };
            setFilters(next);
            load(next).catch((err) => setError(err.message));
          }}
        >
          <Field label="Passport Number">
            <Input
              value={passportInput}
              onChange={(e) => setPassportInput(e.target.value)}
              placeholder="Search by passport"
            />
          </Field>
          <div className="flex items-end gap-2">
            <Button type="submit" variant="brand">
              Search
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setPassportInput('');
                const next = {
                  agencyId: '',
                  dateFrom: '',
                  dateTo: '',
                  status: '',
                  passport: '',
                };
                setFilters(next);
                load(next).catch((err) => setError(err.message));
              }}
            >
              Clear
            </Button>
          </div>
        </form>

        <form
          className="mb-5 grid gap-3 md:grid-cols-2 lg:grid-cols-5"
          onSubmit={(e) => {
            e.preventDefault();
            const next = { ...filters, passport: passportInput.trim() };
            setFilters(next);
            load(next).catch((err) => setError(err.message));
          }}
        >
          <Field label="Agency">
            <Select
              value={filters.agencyId}
              onChange={(e) => setFilters({ ...filters, agencyId: e.target.value })}
            >
              <option value="">All agencies</option>
              {agencies.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">All</option>
              <option value="FIT">FIT</option>
              <option value="UNFIT">UNFIT</option>
              <option value="FAILED_UP">HELD UP</option>
              <option value="NO_REPORT">No Report</option>
            </Select>
          </Field>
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
            { key: 'sl', label: 'SL' },
            {
              key: 'entryDate',
              label: 'Date',
              render: (r) => formatDate(r.entryDate),
            },
            {
              key: 'workerCode',
              label: 'ID',
              render: (r) => (
                <span>
                  {r.workerCode || '—'}
                  {r.agency?.name ? (
                    <span className="text-[var(--color-mute)]"> · {r.agency.name}</span>
                  ) : null}
                </span>
              ),
            },
            { key: 'name', label: 'Name' },
            {
              key: 'passport',
              label: 'Passport',
              render: (r) => r.passportNumber || r.passportMasked || '—',
            },
            {
              key: 'status',
              label: 'Status',
              render: (r) =>
                r.latestReport ? (
                  <StatusBadge status={r.latestReport.status} />
                ) : (
                  'No report'
                ),
            },
            {
              key: 'attend',
              label: 'Attend',
              render: (r) => (
                <button
                  type="button"
                  className="border border-[var(--color-line-strong)] px-3 py-1.5 text-xs font-semibold"
                  onClick={() => {
                    setAttendWorker(r);
                    setAttendValue(r.attend || 'PENDING');
                  }}
                >
                  {attendLabel(r.attend)}
                </button>
              ),
            },
            {
              key: 'actions',
              label: 'Action',
              render: (r) => (
                <button
                  type="button"
                  className="font-semibold text-[var(--color-brand)]"
                  onClick={() => openWorker(r.id)}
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
        title="Register worker"
        subtitle="One-column worker entry"
      >
        <form className="mx-auto max-w-md space-y-4" onSubmit={onRegister}>
          {formError ? <Alert>{formError}</Alert> : null}
          <Field label="Worker Name">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </Field>
          <Field label="Passport Number">
            <Input
              value={form.passportNumber}
              onChange={(e) => setForm({ ...form, passportNumber: e.target.value })}
              required
            />
          </Field>
          <Field label="Agency">
            <Select
              value={form.agencyId}
              onChange={(e) => setForm({ ...form, agencyId: e.target.value })}
              required
            >
              <option value="">
                {agencies.length ? 'Select agency' : 'No agency yet — create one first'}
              </option>
              {agencies.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
            {!agencies.length ? (
              <p className="mt-2 text-sm text-[var(--color-mute)]">
                Go to <strong>Agencies</strong> and create an agency, then open this form again.
              </p>
            ) : null}
          </Field>
          <Field label="Entry Date">
            <Input
              type="date"
              value={form.entryDate}
              onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
              required
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" disabled={loading}>
              {loading ? 'Saving…' : 'Register'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(attendWorker)}
        onClose={() => setAttendWorker(null)}
        title="Update attend"
        subtitle={attendWorker ? `${attendWorker.name} · ${attendWorker.workerCode}` : ''}
      >
        <form className="space-y-4" onSubmit={onAttendSave}>
          <Field label="Attend">
            <Select value={attendValue} onChange={(e) => setAttendValue(e.target.value)}>
              <option value="PENDING">Pending</option>
              <option value="YES">Yes</option>
              <option value="NO">No</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAttendWorker(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" disabled={attendLoading}>
              {attendLoading ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewWorker)}
        onClose={() => setViewWorker(null)}
        title={viewWorker?.name || 'Worker'}
        subtitle={
          viewWorker
            ? `${viewWorker.workerCode} · Passport ${viewWorker.passportNumber || viewWorker.passportMasked}`
            : ''
        }
        wide
        footer={
          viewWorker ? (
            <div className="flex justify-end">
              <Button
                variant="brand"
                onClick={() => {
                  setUploadError('');
                  setDetails('');
                  setStatus('PENDING');
                  setFile(null);
                  setUploadOpen(true);
                }}
              >
                Add report
              </Button>
            </div>
          ) : null
        }
      >
        {viewWorker ? (
          <div className="space-y-6">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="border-b border-[var(--color-line)] pb-2">
                <dt className="text-[var(--color-mute)]">Agency</dt>
                <dd className="mt-1 font-medium">{viewWorker.agency?.name || '—'}</dd>
              </div>
              <div className="border-b border-[var(--color-line)] pb-2">
                <dt className="text-[var(--color-mute)]">Entry date</dt>
                <dd className="mt-1 font-medium">{formatDate(viewWorker.entryDate)}</dd>
              </div>
              <div className="border-b border-[var(--color-line)] pb-2">
                <dt className="text-[var(--color-mute)]">Passport</dt>
                <dd className="mt-1 font-medium">
                  {viewWorker.passportNumber || viewWorker.passportMasked || '—'}
                </dd>
              </div>
              <div className="border-b border-[var(--color-line)] pb-2">
                <dt className="text-[var(--color-mute)]">Attend</dt>
                <dd className="mt-1 font-medium">{attendLabel(viewWorker.attend)}</dd>
              </div>
              <div className="border-b border-[var(--color-line)] pb-2">
                <dt className="text-[var(--color-mute)]">Latest status</dt>
                <dd className="mt-1 font-medium">
                  {viewWorker.latestReport
                    ? statusLabel(viewWorker.latestReport.status)
                    : 'No report'}
                </dd>
              </div>
            </dl>
            <div>
              <h3 className="mb-3 font-display text-lg font-bold tracking-tight">Report history</h3>
              <Table
                columns={[
                  {
                    key: 'status',
                    label: 'Status',
                    render: (r) => <StatusBadge status={r.status} />,
                  },
                  { key: 'originalFilename', label: 'File' },
                  { key: 'details', label: 'Note' },
                  {
                    key: 'uploadedAt',
                    label: 'Uploaded',
                    render: (r) => formatDateTime(r.uploadedAt),
                  },
                  {
                    key: 'preview',
                    label: 'Preview',
                    render: (r) => (
                      <div className="flex gap-3">
                        <a
                          className="font-semibold text-[var(--color-brand)]"
                          href={`/api/v1/hospital/reports/${r.id}/download`}
                        >
                          Download
                        </a>
                        <a
                          className="font-semibold text-[var(--color-brand)]"
                          href={`/api/v1/hospital/reports/${r.id}/view`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View
                        </a>
                      </div>
                    ),
                  },
                ]}
                rows={viewWorker.reports || []}
                empty="Please wait... / No report found"
              />
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Add report"
        subtitle={viewWorker ? `Upload PDF for ${viewWorker.name}` : ''}
      >
        <form className="space-y-4" onSubmit={onUpload}>
          {uploadError ? <Alert>{uploadError}</Alert> : null}
          <Field label="PDF Report">
            <Input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
            />
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="PENDING">Pending</option>
              <option value="FIT">Fit</option>
              <option value="UNFIT">Unfit</option>
              <option value="FAILED_UP">Held Up</option>
            </Select>
          </Field>
          <Field label="Note (optional)">
            <Textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" disabled={uploadLoading}>
              {uploadLoading ? 'Uploading…' : 'Upload'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
