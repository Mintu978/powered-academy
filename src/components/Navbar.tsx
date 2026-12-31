import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  BookOpen,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Globe,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Navbar() {
  const { user, cms, currency, setCurrency, logout, purchaseRequests } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const pendingCount =
    user?.role === 'admin' ? purchaseRequests.filter((p) => p.status === 'Pending').length : 0;

  const announcementBg =
    cms.announcement.variant === 'emerald'
      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
      : cms.announcement.variant === 'amber'
        ? 'bg-amber-500/15 border-amber-500/30 text-amber-200'
        : 'bg-indigo-500/15 border-indigo-500/30 text-indigo-200';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-white' : 'text-slate-300 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 no-print">
      {cms.announcement?.enabled && cms.announcement.message && (
        <div className={`border-b px-4 py-2 text-center text-xs sm:text-sm ${announcementBg}`}>
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 flex-wrap">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>{cms.announcement.message}</span>
            {cms.announcement.linkLabel && cms.announcement.linkUrl && (
              <Link
                to={cms.announcement.linkUrl}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-4 hover:opacity-80"
              >
                {cms.announcement.linkLabel}
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      )}

      <nav className="border-b border-slate-800/80 bg-[#07090f]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 group">
            {cms.logoUrl ? (
              <img
                src={cms.logoUrl}
                alt={cms.siteName}
                className="h-9 w-9 rounded-xl object-cover border border-slate-700"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 font-display text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition-transform group-hover:scale-105">
                {cms.logoText || 'AP'}
              </div>
            )}
            <div className="flex flex-col leading-none">
              <span className="font-display text-base font-bold tracking-tight text-white">
                {cms.siteName}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-widest text-indigo-400">
                AI E-Learning
              </span>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-7">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/courses" className={navLinkClass}>
              Courses
            </NavLink>
            {user && (
              <NavLink to="/dashboard" className={navLinkClass}>
                My Learning
              </NavLink>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={({ isActive }) => `${navLinkClass({ isActive })} inline-flex items-center gap-1.5`}>
                <ShieldCheck className="h-4 w-4 text-indigo-400" />
                Admin
                {pendingCount > 0 && (
                  <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                    {pendingCount}
                  </span>
                )}
              </NavLink>
            )}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={() => setCurrency(currency === 'ETB' ? 'USD' : 'ETB')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500/50 hover:text-white transition-colors"
              title="Switch display currency"
            >
              <Globe className="h-3.5 w-3.5 text-indigo-400" />
              {currency}
            </button>

            {user ? (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 py-1 pl-1.5 pr-3 hover:border-slate-700 transition-colors"
                >
                  <img
                    src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=6366f1&color=fff`}
                    alt={user.name}
                    className="h-6 w-6 rounded-md object-cover"
                  />
                  <span className="text-xs font-medium text-slate-200 max-w-[110px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 transition-colors"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-800 bg-[#0b0f19] px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2">
              <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800">
                Home
              </Link>
              <Link to="/courses" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800">
                <BookOpen className="h-4 w-4 text-indigo-400" />
                Courses
              </Link>
              {user && (
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800">
                  <LayoutDashboard className="h-4 w-4 text-emerald-400" />
                  My Learning
                </Link>
              )}
              {user?.role === 'admin' && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-indigo-300 hover:bg-slate-800">
                  <ShieldCheck className="h-4 w-4" />
                  Admin Dashboard
                  {pendingCount > 0 && (
                    <span className="ml-auto rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-slate-950">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-3">
              <button
                onClick={() => setCurrency(currency === 'ETB' ? 'USD' : 'ETB')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200"
              >
                <Globe className="h-3.5 w-3.5 text-indigo-400" />
                Currency: {currency}
              </button>
              {user ? (
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                    navigate('/');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-400"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-white">
                    Log in
                  </Link>
                  <Link to="/signup" onClick={() => setMobileOpen(false)} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white">
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
