import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { formatDate, formatDateTime } from '../lib/dates';
import {
  Alert,
  BrandMark,
  Button,
  Field,
  Input,
  Modal,
  PageShell,
  Panel,
  StatusBadge,
  Table,
} from '../components/ui';

export default function FindReport() {
  const [passportNumber, setPassportNumber] = useState('');
  const [items, setItems] = useState(null);
  const [emptyMessage, setEmptyMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  async function onSearch(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/public/report/lookup', {
        passportNumber: passportNumber.trim(),
      });
      setItems(res.data.items || []);
      setEmptyMessage(res.data.emptyMessage || 'No report found for this passport number');
    } catch (err) {
      setError(err.message);
      setItems([]);
      setEmptyMessage('No report found for this passport number');
    } finally {
      setLoading(false);
    }
  }

  function onClear() {
    setPassportNumber('');
    setItems(null);
    setEmptyMessage('');
    setError('');
    setViewItem(null);
  }

  return (
    <div className="min-h-screen px-5 py-10 md:px-8">
      <div className="mx-auto max-w-6xl anim-rise">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <BrandMark />
          <Link
            to="/login"
            className="text-sm font-semibold text-[var(--color-brand)] hover:underline"
          >
            Sign in
          </Link>
        </div>

        <PageShell
          title="Find Report"
          subtitle="Enter a passport number to view the worker’s medical report (public)"
        >
          {error ? <Alert>{error}</Alert> : null}

          <Panel>
            <form
              className="grid gap-3 md:grid-cols-[1fr_auto_auto]"
              onSubmit={onSearch}
            >
              <Field label="Passport Number">
                <Input
                  value={passportNumber}
                  onChange={(e) => setPassportNumber(e.target.value)}
                  placeholder="Enter passport number"
                  required
                />
              </Field>
              <div className="flex items-end gap-2">
                <Button type="submit" variant="brand" disabled={loading}>
                  {loading ? 'Searching…' : 'Search'}
                </Button>
                <Button type="button" variant="secondary" onClick={onClear}>
                  Clear
                </Button>
              </div>
            </form>

            {items !== null ? (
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
                            <span className="text-[var(--color-mute)]">
                              {' '}
                              · {r.worker.agency.name}
                            </span>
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
                      render: (r) =>
                        r.worker?.passportNumber || r.worker?.passportMasked || '—',
                    },
                    {
                      key: 'agency',
                      label: 'Agency',
                      render: (r) => r.worker?.agency?.name || '—',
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
                      render: (r) =>
                        r.uploadedAt ? formatDateTime(r.uploadedAt) : '—',
                    },
                    {
                      key: 'note',
                      label: 'Note',
                      render: (r) => r.details || '—',
                    },
                    {
                      key: 'preview',
                      label: 'Action',
                      render: (r) => {
                        if (!r.accessToken) {
                          return <span className="text-[var(--color-mute)]">—</span>;
                        }
                        return (
                          <div className="flex gap-3">
                            <a
                              className="font-semibold text-[var(--color-brand)]"
                              href={`/api/v1/public/report/${r.accessToken}/download`}
                            >
                              Download
                            </a>
                            <button
                              type="button"
                              className="font-semibold text-[var(--color-brand)]"
                              onClick={() => setViewItem(r)}
                            >
                              Preview
                            </button>
                          </div>
                        );
                      },
                    },
                  ]}
                  rows={items}
                  empty={emptyMessage || 'No report found for this passport number'}
                />
              </div>
            ) : null}
          </Panel>

          <Modal
            open={Boolean(viewItem)}
            onClose={() => setViewItem(null)}
            title="Report preview"
            subtitle={viewItem?.worker?.name}
            wide
            footer={
              viewItem?.accessToken ? (
                <div className="flex justify-end gap-2">
                  <a
                    className="inline-flex border border-[var(--color-line-strong)] px-5 py-2.5 text-sm font-semibold"
                    href={`/api/v1/public/report/${viewItem.accessToken}/download`}
                  >
                    Download
                  </a>
                  <a
                    className="inline-flex bg-[var(--color-brand)] px-5 py-2.5 text-sm font-semibold text-white"
                    href={`/api/v1/public/report/${viewItem.accessToken}/view`}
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
              <div className="space-y-4">
                <dl className="space-y-3 text-sm">
                  {[
                    ['ID', viewItem.worker?.workerCode],
                    ['Agency', viewItem.worker?.agency?.name || '—'],
                    ['Date', formatDate(viewItem.worker?.entryDate)],
                    [
                      'Passport',
                      viewItem.worker?.passportNumber || viewItem.worker?.passportMasked,
                    ],
                    [
                      'Status',
                      viewItem.noReport || !viewItem.status
                        ? 'No report'
                        : viewItem.status === 'FAILED_UP'
                          ? 'Held Up'
                          : viewItem.status,
                    ],
                    [
                      'Uploaded',
                      viewItem.uploadedAt ? formatDateTime(viewItem.uploadedAt) : '—',
                    ],
                    ['Note', viewItem.details || '—'],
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
                {viewItem.accessToken ? (
                  <iframe
                    title="Report PDF"
                    className="h-[70vh] w-full border border-[var(--color-line)]"
                    src={`/api/v1/public/report/${viewItem.accessToken}/view`}
                  />
                ) : null}
              </div>
            ) : null}
          </Modal>
        </PageShell>
      </div>
    </div>
  );
}
