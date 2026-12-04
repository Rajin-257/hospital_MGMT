/** Parse YYYY-MM-DD (or ISO) as a calendar day in UTC to avoid TZ shifts with MySQL DATE. */
export function parseDayStart(value) {
  if (!value) return undefined;
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return undefined;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
  }
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0));
}

export function parseDayEnd(value) {
  if (!value) return undefined;
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return undefined;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
  }
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999));
}

export function formatDate(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toISOString().slice(0, 10);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

export function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

export function statusLabel(status) {
  if (status === 'FAILED_UP') return 'Held Up';
  return status || '—';
}

export function attendLabel(attend) {
  if (attend === 'YES') return 'Yes';
  if (attend === 'NO') return 'No';
  return 'Pending';
}
