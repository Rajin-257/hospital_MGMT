import { useEffect } from 'react';

export function Modal({ open, onClose, title, subtitle, children, wide = false, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close modal backdrop"
        className="absolute inset-0 bg-[rgba(23,33,43,0.48)] backdrop-blur-[2px] anim-fade"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative z-10 flex max-h-[92vh] w-full flex-col border border-[var(--color-line)] bg-white shadow-[0_24px_80px_rgba(23,33,43,0.18)] anim-modal ${
          wide ? 'max-w-3xl' : 'max-w-lg'
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-line)] px-5 py-4 md:px-6">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--color-ink)]">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-semibold text-[var(--color-mute)] transition hover:text-[var(--color-ink)]"
          >
            Close
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5 md:px-6">{children}</div>
        {footer ? (
          <div className="border-t border-[var(--color-line)] px-5 py-4 md:px-6">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

export function PageShell({ title, subtitle, actions, children }) {
  return (
    <div className="anim-fade space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-line)] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-[2rem] leading-none text-[var(--color-ink)] md:text-[2.35rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 text-[0.95rem] text-[var(--color-ink-soft)]">{subtitle}</p>
          ) : null}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}

export function Panel({ children, className = '', flush = false }) {
  return (
    <div
      className={`border border-[var(--color-line)] bg-[var(--color-panel)] ${
        flush ? '' : 'p-6 md:p-7'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Field({ label, children, error }) {
  return (
    <label className="block space-y-2">
      <span className="text-[0.8rem] font-semibold tracking-[0.04em] text-[var(--color-ink-soft)] uppercase">
        {label}
      </span>
      {children}
      {error ? <span className="block text-sm text-[var(--color-accent)]">{error}</span> : null}
    </label>
  );
}

const controlClass =
  'w-full border border-[var(--color-line-strong)] bg-[var(--color-panel)] px-3.5 py-3 text-[0.95rem] text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-mute)] focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]';

export function Input(props) {
  return <input {...props} className={`${controlClass} ${props.className || ''}`} />;
}

export function Select(props) {
  return <select {...props} className={`${controlClass} ${props.className || ''}`} />;
}

export function Textarea(props) {
  return <textarea {...props} className={`${controlClass} ${props.className || ''}`} />;
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary:
      'bg-[var(--color-ink)] text-white hover:bg-[var(--color-brand)] disabled:opacity-50',
    brand:
      'bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-dark)] disabled:opacity-50',
    secondary:
      'border border-[var(--color-line-strong)] bg-transparent text-[var(--color-ink)] hover:border-[var(--color-ink)] hover:bg-white disabled:opacity-50',
    ghost:
      'bg-transparent text-[var(--color-ink-soft)] hover:text-[var(--color-ink)] disabled:opacity-50',
    danger: 'bg-[var(--color-accent)] text-white hover:opacity-90 disabled:opacity-50',
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold tracking-[-0.01em] transition duration-200 active:scale-[0.98] ${styles[variant] || styles.primary} ${className}`}
    />
  );
}

export function Alert({ tone = 'error', children }) {
  const colors =
    tone === 'success'
      ? 'border-[var(--color-brand)]/30 bg-[var(--color-brand-soft)] text-[var(--color-brand-dark)]'
      : tone === 'info'
        ? 'border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[var(--color-ink-soft)]'
        : 'border-rose-300/70 bg-rose-50 text-rose-900';
  return <div className={`border px-4 py-3 text-sm ${colors}`}>{children}</div>;
}

export function StatCard({ label, value, tone = 'default' }) {
  const bar = {
    default: 'bg-[var(--color-ink)]',
    ok: 'bg-[var(--color-ok)]',
    bad: 'bg-[var(--color-accent)]',
    warn: 'bg-[var(--color-warn)]',
  };
  return (
    <div className="border border-[var(--color-line)] bg-[var(--color-panel)] p-5">
      <div className={`mb-4 h-0.5 w-8 ${bar[tone] || bar.default}`} />
      <div className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-[var(--color-mute)]">
        {label}
      </div>
      <div className="mt-2 font-display text-3xl tracking-tight text-[var(--color-ink)]">
        {value}
      </div>
    </div>
  );
}

export function Table({ columns, rows, empty = 'No records found' }) {
  if (!rows?.length) {
    return (
      <div className="py-14 text-center text-sm text-[var(--color-mute)]">{empty}</div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--color-line)]">
            {columns.map((c) => (
              <th
                key={c.key}
                className="px-3 py-3 text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-[var(--color-mute)]"
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className="border-b border-[var(--color-line)] transition hover:bg-[var(--color-surface)]/70"
            >
              {columns.map((c) => (
                <td key={c.key} className="px-3 py-3.5 align-middle text-[var(--color-ink)]">
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatusBadge({ status }) {
  const map = {
    FIT: 'text-[var(--color-ok)]',
    UNFIT: 'text-[var(--color-accent)]',
    FAILED_UP: 'text-[var(--color-warn)]',
    PENDING: 'text-[var(--color-mute)]',
  };
  const label = status === 'FAILED_UP' ? 'Held Up' : status;
  return (
    <span
      className={`text-[0.75rem] font-semibold uppercase tracking-[0.06em] ${map[status] || map.PENDING}`}
    >
      {label}
    </span>
  );
}

export function BrandMark({ className = '', light = false }) {
  return (
    <span
      className={`font-display text-xl font-bold tracking-tight ${
        light ? 'text-white' : 'text-[var(--color-ink)]'
      } ${className}`}
    >
      FWCMS<span className={light ? 'text-teal-200' : 'text-[var(--color-brand)]'}>Report</span>
    </span>
  );
}
