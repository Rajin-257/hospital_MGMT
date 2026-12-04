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
  StatCard,
  StatusBadge,
  Table,
} from '../../components/ui';

function statusLabel(status) {
  if (status === 'FAILED_UP') return 'Held Up';
  return status;
}

function attendLabel(attend) {
  if (attend === 'YES') return 'Yes';
  if (attend === 'NO') return 'No';
  return 'Pending';
}

const today = todayInputValue();

export default function Reports() {
  const [items, setItems] = useState([]);
  const [agencies, setAgencies] = useState([]);
  const [summary, setSummary] = useState({
    totalWorker: 0,
    totalFit: 0,
    totalUnfit: 0,
    totalHeldUp: 0,
  });
  const [filters, setFilters] = useState({
    agencyId: '',
    dateFrom: today,
    dateTo: today,
    status: '',
    passport: '',
  });
  const [passportInput, setPassportInput] = useState('');
  const [error, setError] = useState('');
  const [emptyMessage, setEmptyMessage] = useState('No report found');
  const [viewItem, setViewItem] = useState(null);
  const [loading, setLoading] = useState(false);

  async function load(next = filters) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (next.agencyId) params.set('agencyId', next.agencyId);
      if (next.dateFrom) params.set('dateFrom', next.dateFrom);
      if (next.dateTo) params.set('dateTo', next.dateTo);
      if (next.status) params.set('status', next.status);
      if (next.passport) params.set('passport', next.passport);
      params.set('pageSize', '200');
      const res = await api.get(`/hospital/reports?${params.toString()}`);
      setItems(res.data.items || []);
      setSummary(
        res.data.summary || {
          totalWorker: 0,
          totalFit: 0,
          totalUnfit: 0,
          totalHeldUp: 0,
        }
      );
      setEmptyMessage(res.data.emptyMessage || 'No report found');
    } catch (err) {
      setError(err.message);
      setItems([]);
      setEmptyMessage('No report found');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
    api
      .get('/hospital/workers/agencies')
      .then((agencyRes) => setAgencies(Array.isArray(agencyRes.data) ? agencyRes.data : []))
      .catch((err) => setError(err.message));
  }, []);

  function applyStatus(status) {
    const next = { ...filters, status };
    setFilters(next);
    load(next).catch((err) => setError(err.message));
  }

  function onPassportSearch(e) {
    e.preventDefault();
    const next = { ...filters, passport: passportInput.trim() };
    setFilters(next);
    load(next).catch((err) => setError(err.message));
  }

  function onClear() {
    const next = {
      agencyId: '',
      dateFrom: today,
      dateTo: today,
      status: '',
      passport: '',
    };
    setPassportInput('');
    setFilters(next);
    load(next).catch((err) => setError(err.message));
  }

  const reportId = (r) => r.reportId || (r.noReport ? null : r.id);

  return (
    <PageShell title="Reports" subtitle="Hospital report monitoring">
      {error ? <Alert>{error}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Worker" value={summary.totalWorker} />
        <StatCard label="Total Fit" value={summary.totalFit} tone="ok" />
        <StatCard label="Total Unfit" value={summary.totalUnfit} tone="bad" />
        <StatCard label="Total Held Up" value={summary.totalHeldUp} tone="warn" />
      </div>

      <Panel className="mt-6">
        <form
          className="mb-4 grid gap-3 md:grid-cols-[1fr_auto_auto]"
          onSubmit={onPassportSearch}
        >
          <Field label="Passport Number">
            <Input
              value={passportInput}
              onChange={(e) => setPassportInput(e.target.value)}
              placeholder="Search by passport"
            />
          </Field>
          <div className="flex items-end gap-2">
            <Button type="submit" variant="brand" disabled={loading}>
              Search
            </Button>
            <Button type="button" variant="secondary" onClick={onClear}>
              Clear
            </Button>
          </div>
        </form>

        <form
          className="grid gap-3 md:grid-cols-2 lg:grid-cols-6"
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
          <div className="flex flex-wrap items-end gap-2 lg:col-span-3">
            <Button
              type="button"
              variant={filters.status === '' ? 'brand' : 'secondary'}
              onClick={() => applyStatus('')}
            >
              All
            </Button>
            <Button
              type="button"
              variant={filters.status === 'FIT' ? 'brand' : 'secondary'}
              onClick={() => applyStatus('FIT')}
            >
              FIT
            </Button>
            <Button
              type="button"
              variant={filters.status === 'UNFIT' ? 'brand' : 'secondary'}
              onClick={() => applyStatus('UNFIT')}
            >
              UNFIT
            </Button>
            <Button
              type="button"
              variant={filters.status === 'FAILED_UP' ? 'brand' : 'secondary'}
              onClick={() => applyStatus('FAILED_UP')}
            >
              HELD UP
            </Button>
            <Button
              type="button"
              variant={filters.status === 'NO_REPORT' ? 'brand' : 'secondary'}
              onClick={() => applyStatus('NO_REPORT')}
            >
              No Report
            </Button>
            <Button type="submit" variant="brand">
              {loading ? 'Filtering…' : 'Filter'}
            </Button>
          </div>
        </form>

        <div className="mt-6">
          <Table
            columns={[
              { key: 'sl', label: 'SL' },
              {
                key: 'date',
                label: 'Date',
                render: (r) => formatDate(r.worker?.entryDate),
              },
              {
                key: 'id',
                label: 'ID',
                render: (r) => (
                  <span>
                    {r.worker?.workerCode || '—'}
                    {r.worker?.agency?.name ? (
                      <span className="text-[var(--color-mute)]"> · {r.worker.agency.name}</span>
                    ) : null}
                  </span>
                ),
              },
              {
                key: 'name',
                label: 'Name',
                render: (r) => r.worker?.name,
              },
              {
                key: 'passport',
                label: 'Passport',
                render: (r) => r.worker?.passportNumber || r.worker?.passportMasked || '—',
              },
              {
                key: 'status',
                label: 'Status',
                render: (r) =>
                  r.noReport || !r.status ? (
                    <span className="text-[var(--color-mute)]">No report</span>
                  ) : (
                    <StatusBadge status={r.status} />
                  ),
              },
              {
                key: 'uploadedAt',
                label: 'Uploaded Date',
                render: (r) => (r.uploadedAt ? formatDateTime(r.uploadedAt) : '—'),
              },
              {
                key: 'note',
                label: 'Note',
                render: (r) => r.details || '—',
              },
              {
                key: 'preview',
                label: 'Preview',
                render: (r) => {
                  const id = reportId(r);
                  if (!id) {
                    return <span className="text-[var(--color-mute)]">—</span>;
                  }
                  return (
                    <div className="flex gap-3">
                      <a
                        className="font-semibold text-[var(--color-brand)]"
                        href={`/api/v1/hospital/reports/${id}/download`}
                      >
                        Download
                      </a>
                      <button
                        type="button"
                        className="font-semibold text-[var(--color-brand)]"
                        onClick={() => setViewItem(r)}
                      >
                        View
                      </button>
                    </div>
                  );
                },
              },
            ]}
            rows={items}
            empty={emptyMessage}
          />
        </div>
      </Panel>

      <Modal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title="Report preview"
        subtitle={viewItem?.worker?.name}
        wide
        footer={
          viewItem && reportId(viewItem) ? (
            <div className="flex justify-end gap-2">
              <a
                className="inline-flex border border-[var(--color-line-strong)] px-5 py-2.5 text-sm font-semibold"
                href={`/api/v1/hospital/reports/${reportId(viewItem)}/download`}
              >
                Download
              </a>
              <a
                className="inline-flex bg-[var(--color-brand)] px-5 py-2.5 text-sm font-semibold text-white"
                href={`/api/v1/hospital/reports/${reportId(viewItem)}/view`}
                target="_blank"
                rel="noreferrer"
              >
                Open PDF
              </a>
            </div>
          ) : null
        }
      >
        {viewItem ? (
          <dl className="space-y-3 text-sm">
            {[
              ['ID', viewItem.worker?.workerCode],
              ['Agency', viewItem.worker?.agency?.name || '—'],
              ['Date', formatDate(viewItem.worker?.entryDate)],
              [
                'Passport',
                viewItem.worker?.passportNumber || viewItem.worker?.passportMasked,
              ],
              ['Attend', attendLabel(viewItem.worker?.attend)],
              [
                'Status',
                viewItem.noReport || !viewItem.status
                  ? 'No report'
                  : statusLabel(viewItem.status),
              ],
              [
                'Uploaded',
                viewItem.uploadedAt ? formatDateTime(viewItem.uploadedAt) : '—',
              ],
              ['Note', viewItem.details || '—'],
              ['File', viewItem.originalFilename || '—'],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 border-b border-[var(--color-line)] pb-2"
              >
                <dt className="text-[var(--color-mute)]">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </Modal>
    </PageShell>
  );
}
