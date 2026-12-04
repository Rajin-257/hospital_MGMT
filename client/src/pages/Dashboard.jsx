import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Alert, PageShell, Panel, StatCard, StatusBadge, Table } from '../components/ui';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (user.role === 'AGENCY') {
          const res = await api.get('/agency/dashboard');
          if (active) setData(res.data);
        } else {
          const res = await api.get('/dashboard');
          if (active) setData(res.data);
        }
      } catch (err) {
        if (active) setError(err.message);
      }
    })();
    return () => {
      active = false;
    };
  }, [user.role]);

  if (error) return <Alert>{error}</Alert>;
  if (!data) {
    return <div className="anim-fade text-sm text-[var(--color-mute)]">Loading dashboard…</div>;
  }

  if (user.role === 'SUPER_ADMIN') {
    return (
      <PageShell title="Overview" subtitle="System-wide activity at a glance">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Hospitals" value={data.hospitals} />
          <StatCard label="Agencies" value={data.agencies} />
          <StatCard label="Workers" value={data.workers} />
          <StatCard label="Reports" value={data.reports} />
        </div>
      </PageShell>
    );
  }

  if (user.role === 'HOSPITAL') {
    return (
      <PageShell title="Dashboard" subtitle={user.hospital?.name || 'Your hospital'}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Workers" value={data.workers} />
          <StatCard label="Reports" value={data.reports} />
          <StatCard label="Today" value={data.todayUploads} tone="ok" />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Fit" value={data.status.fit} tone="ok" />
          <StatCard label="Unfit" value={data.status.unfit} tone="bad" />
          <StatCard label="Failed Up" value={data.status.failedUp} tone="warn" />
          <StatCard label="Pending" value={data.status.pending} />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Dashboard" subtitle={user.agency?.name || 'Your agency'}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total" value={data.summary.total} />
        <StatCard label="Fit" value={data.summary.fit} tone="ok" />
        <StatCard label="Unfit" value={data.summary.unfit} tone="bad" />
        <StatCard label="Failed Up" value={data.summary.failedUp} tone="warn" />
      </div>

      <Panel className="mt-6" flush>
        <div className="border-b border-[var(--color-line)] px-6 py-4">
          <div className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-[var(--color-mute)]">
            Today · {data.today.date}
          </div>
          <div className="mt-1 font-display text-xl font-bold tracking-tight">
            {data.today.uploadedReports} report
            {data.today.uploadedReports === 1 ? '' : 's'} uploaded
          </div>
        </div>
        <div className="px-3 py-2 md:px-4">
          <Table
            columns={[
              { key: 'workerName', label: 'Worker' },
              {
                key: 'passport',
                label: 'Passport',
                render: (r) => r.passportNumber || r.passportMasked || '—',
              },
              { key: 'hospitalName', label: 'Hospital' },
              {
                key: 'status',
                label: 'Status',
                render: (r) => <StatusBadge status={r.status} />,
              },
              {
                key: 'uploadedAt',
                label: 'Uploaded',
                render: (r) => new Date(r.uploadedAt).toLocaleString(),
              },
            ]}
            rows={data.recentReports}
            empty="No recent reports"
          />
        </div>
      </Panel>
    </PageShell>
  );
}
