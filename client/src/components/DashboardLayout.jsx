import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, Bot, Building2, ChevronDown, LayoutGrid, LogOut, Menu, Wallet, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LogoMark } from './Logo';
import { fetchProfile } from '../lib/api';

const XP_PER_LEVEL = 500;

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/dashboard/personal-finance', label: 'Personal Finance', icon: Wallet },
  { to: '/dashboard/business-simulation', label: 'Business', icon: Building2 },
  { to: '/dashboard/learning-hub', label: 'Lessons', icon: BookOpen },
  { to: '/dashboard/ai-mentor', label: 'AI Mentor', icon: Bot },
];

/**
 * Who's signed in, and how far to the next level: the initial sits inside an orange XP ring.
 * Opens a small menu with the level detail and Log out.
 */
function AccountChip({ name, path }) {
  const [profile, setProfile] = useState(null);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    let live = true;
    fetchProfile()
      .then((p) => live && setProfile(p?.profile || p))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [path]);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const xp = profile?.xp ?? 0;
  const level = profile?.level ?? 1;
  const into = xp % XP_PER_LEVEL;
  const badges = profile?.badges?.length ?? 0;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`${name}, level ${level}, ${into} of ${XP_PER_LEVEL} XP. Open account menu`}
        className={`group flex items-center gap-3 rounded-full py-1 pl-1 pr-3 transition-colors duration-200 hover:bg-white ${open ? 'bg-white' : ''}`}
      >
        <span className="relative">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#cfe5cf] text-[1rem] font-medium text-[#20402a]">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <span className="num absolute -bottom-1 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1 text-[0.6875rem] font-semibold leading-none text-ink ring-2 ring-[#f1efea]">
            {level}
          </span>
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-[10rem] truncate text-[0.9375rem] text-ink">{name}</span>
          <span className="mt-1 flex items-center gap-2">
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-amber-soft">
              <span className="block h-full rounded-full bg-amber transition-[width] duration-700 ease-out" style={{ width: `${Math.max(4, (into / XP_PER_LEVEL) * 100)}%` }} />
            </span>
            <span className="num text-[0.75rem] text-amber-deep">{into}/{XP_PER_LEVEL} XP</span>
          </span>
        </span>
        <ChevronDown className={`hidden h-4 w-4 text-muted transition-transform duration-200 sm:block ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" className="modal-panel absolute right-0 top-full z-30 mt-2 w-72 rounded-[1.5rem] bg-white p-2 shadow-[0_24px_48px_-20px_rgb(22_24_26/0.4)]">
          <div className="px-4 pb-4 pt-3">
            <p className="truncate text-[1rem] text-ink">{name}</p>
            <p className="num mt-3 flex items-baseline justify-between text-[0.875rem]">
              <span className="text-ink">Level {level}</span>
              <span className="text-amber-deep">
                {into} / {XP_PER_LEVEL} XP
              </span>
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-amber-soft">
              <div className="h-full rounded-full bg-amber transition-[width] duration-700 ease-out" style={{ width: `${(into / XP_PER_LEVEL) * 100}%` }} />
            </div>
            <p className="mt-2 text-[0.8125rem] text-muted">
              {XP_PER_LEVEL - into} XP to level {level + 1}
              {badges > 0 && ` · ${badges} badge${badges === 1 ? '' : 's'}`}
            </p>
          </div>
          <Link
            to="/logout"
            role="menuitem"
            className="flex items-center gap-3 rounded-[1rem] px-4 py-3 text-[0.9375rem] text-ink-2 transition-colors hover:bg-loss-soft hover:text-loss"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </Link>
        </div>
      )}
    </div>
  );
}

/** Top bar pill, like the reference's Overview / Transactions / List row. */
function TopPill({ to, label, icon: Icon, end, onNavigate }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[0.9375rem] transition-all duration-150 active:scale-[0.97] ${
          isActive ? 'bg-ink text-white' : 'text-ink-2 hover:bg-white hover:text-ink'
        }`
      }
    >
      <Icon className="h-[1.0625rem] w-[1.0625rem]" strokeWidth={2} />
      {label}
    </NavLink>
  );
}

/** Left icon rail. */
function RailLink({ to, label, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      aria-label={label}
      title={label}
      className={({ isActive }) =>
        `group relative grid h-12 w-12 place-items-center rounded-2xl transition-all duration-150 active:scale-[0.95] ${
          isActive ? 'bg-ink text-white' : 'text-muted hover:text-ink'
        }`
      }
    >
      <Icon className="h-[1.375rem] w-[1.375rem]" strokeWidth={2} />
      <span className="pointer-events-none absolute left-full z-10 ml-3 -translate-x-1 whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-[0.8125rem] text-white opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
        {label}
      </span>
    </NavLink>
  );
}

export default function DashboardLayout() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Student';

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
    document.title = 'MoneyVerse';
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#f1efea]">
      <div className="mx-auto max-w-[80rem] pb-12">
        {/* Top bar */}
        <header className="flex items-center gap-3 px-4 py-4 sm:px-6 sm:py-6">
          <Link to="/" aria-label="MoneyVerse home page" className="mr-2 shrink-0 rounded-xl transition-transform duration-200 hover:scale-105 active:scale-95">
            <LogoMark className="h-10 w-10" />
          </Link>

          <nav className="hidden items-center gap-2 xl:flex" aria-label="Sections">
            {NAV_ITEMS.map((item) => (
              <TopPill key={item.to} {...item} />
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <AccountChip name={displayName} path={location.pathname} />
            <button
              type="button"
              className="icon-btn xl:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {menuOpen && (
          <nav className="pop-in flex flex-wrap gap-2 px-4 pb-4 sm:px-6 xl:hidden" aria-label="Sections">
            {NAV_ITEMS.map((item) => (
              <TopPill key={item.to} {...item} />
            ))}
            <Link to="/logout" className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[0.9375rem] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)] sm:hidden">
              <LogOut className="h-4 w-4" /> Log out
            </Link>
          </nav>
        )}

        <div className="flex gap-6 px-3 sm:px-6">
          {/* Rail */}
          <aside className="sticky top-6 hidden w-[4.5rem] shrink-0 flex-col items-center gap-3 self-start rounded-[1.75rem] bg-white py-4 lg:flex xl:hidden">
            <nav className="flex flex-col items-center gap-3" aria-label="App">
              {NAV_ITEMS.map((item) => (
                <RailLink key={item.to} {...item} />
              ))}
            </nav>
            <span className="my-1 h-px w-8 bg-line-strong" aria-hidden="true" />
            <Link
              to="/logout"
              aria-label="Log out"
              title="Log out"
              className="grid h-12 w-12 place-items-center rounded-2xl text-muted transition-colors hover:text-ink"
            >
              <LogOut className="h-[1.375rem] w-[1.375rem]" strokeWidth={2} />
            </Link>
          </aside>

          <main className="min-w-0 flex-1">
            <div key={location.pathname} className="page-enter">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
