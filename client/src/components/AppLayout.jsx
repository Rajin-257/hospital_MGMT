import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { BrandMark, Button } from './ui';

const NAV = {
  SUPER_ADMIN: [
    { to: '/app', label: 'Home', end: true },
    { to: '/app/hospitals', label: 'Centers' },
    { to: '/app/agencies', label: 'Agencies' },
    { to: '/app/account', label: 'Account' },
  ],
  HOSPITAL: [
    { to: '/app', label: 'Dashboard', end: true },
    { to: '/app/hospital-agencies', label: 'Agencies' },
    { to: '/app/workers', label: 'Workers' },
    { to: '/app/reports', label: 'Reports' },
    { to: '/app/account', label: 'Account' },
  ],
  AGENCY: [
    { to: '/app', label: 'Dashboard', end: true },
    { to: '/app/agency-reports', label: 'Reports' },
    { to: '/app/account', label: 'Account' },
  ],
};

function roleLabel(role) {
  return String(role || '')
    .toLowerCase()
    .replaceAll('_', ' ');
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV[user?.role] || [];

  async function onLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-[var(--color-line)] bg-[color-mix(in_srgb,var(--color-paper)_88%,white)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-8">
          <div className="flex items-center gap-4">
            <BrandMark />
            <div className="hidden h-5 w-px bg-[var(--color-line-strong)] sm:block" />
            <div className="hidden text-sm text-[var(--color-ink-soft)] sm:block">
              <span className="font-medium text-[var(--color-ink)]">{user?.username}</span>
              <span className="mx-1.5 text-[var(--color-mute)]">·</span>
              <span className="capitalize">{roleLabel(user?.role)}</span>
            </div>
          </div>

          <nav className="order-3 flex w-full flex-wrap gap-1 border-t border-[var(--color-line)] pt-3 md:order-none md:w-auto md:border-0 md:pt-0">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[var(--color-ink)] text-white'
                      : 'text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Button variant="ghost" onClick={onLogout} className="px-3">
            Log out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
        <Outlet />
      </main>
    </div>
  );
}
