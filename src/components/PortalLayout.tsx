import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Award,
  Clock,
  CreditCard,
  MessageSquare,
  Globe,
  ShieldCheck,
  ShoppingCart,
  LogOut,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  Rocket,
  Sparkles,
  Home,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, cms, currency, setCurrency, logout, purchaseRequests, courses } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const pendingCount =
    user?.role === 'admin' ? purchaseRequests.filter((p) => p.status === 'Pending').length : 0;

  const isPhaseRoute = location.pathname.startsWith('/courses/');
  const currentCourse = isPhaseRoute
    ? courses.find((c) => location.pathname.includes(c.slug) || location.pathname.includes(c.id))
    : null;

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
      isActive
        ? 'bg-[#FFF3E6] text-[#D4731A]'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const renderBreadcrumb = () => {
    const p = location.pathname;
    if (p === '/') {
      return (
        <>
          <Home className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-400">Home</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="font-semibold text-slate-800">My Courses</span>
        </>
      );
    }
    if (p === '/courses') {
      return (
        <>
          <Link to="/" className="text-slate-400 hover:text-slate-700">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="font-semibold text-slate-800">Courses Catalog</span>
        </>
      );
    }
    if (currentCourse) {
      return (
        <>
          <Link to="/" className="text-slate-400 hover:text-slate-700 hidden sm:inline">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300 hidden sm:inline" />
          <Link to="/courses" className="text-slate-400 hover:text-slate-700">Courses</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="font-semibold text-slate-800 truncate max-w-[200px] sm:max-w-[340px]">
            {currentCourse.title}
          </span>
        </>
      );
    }
    if (p === '/dashboard') {
      return (
        <>
          <Link to="/" className="text-slate-400 hover:text-slate-700">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="font-semibold text-slate-800">My Learning & Payments</span>
        </>
      );
    }
    if (p === '/admin') {
      return (
        <>
          <Link to="/" className="text-slate-400 hover:text-slate-700">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="font-semibold text-slate-800">Admin Dashboard</span>
        </>
      );
    }
    if (p.startsWith('/checkout')) {
      return (
        <>
          <Link to="/courses" className="text-slate-400 hover:text-slate-700">Courses</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="font-semibold text-slate-800">Checkout (Chapa / Telebirr)</span>
        </>
      );
    }
    if (p.startsWith('/certificates')) {
      return (
        <>
          <Link to="/dashboard" className="text-slate-400 hover:text-slate-700">My Learning</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="font-semibold text-slate-800">Certificate</span>
        </>
      );
    }
    return <span className="font-semibold text-slate-800">{cms.siteName}</span>;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
        <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 group">
          {cms.logoUrl ? (
            <img src={cms.logoUrl} alt={cms.siteName} className="h-8 w-8 rounded-lg object-cover" />
          ) : (
            <svg viewBox="0 0 36 32" className="h-7 w-7 shrink-0" aria-hidden="true">
              <path d="M2 6h14v4H6v4h8v4H6v4h10v4H2V6z" fill="#1F2937" />
              <path d="M19 6h4.5l5 13L33 6h3l-7 20h-3L19 6z" fill="#E6842A" />
            </svg>
          )}
          <div className="flex flex-col leading-none">
            <span className="font-display text-[15px] font-extrabold tracking-tight text-slate-900 uppercase">
              {cms.siteName.replace(/ Academy$/i, '')}
            </span>
            <span className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#E6842A]">
              Academy
            </span>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navItemClass}>
          <span className="flex items-center gap-3">
            <BookOpen className="h-[18px] w-[18px] text-slate-500" />
            <span>Courses</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </NavLink>

        <NavLink to="/courses" onClick={() => setMobileOpen(false)} className={navItemClass}>
          <span className="flex items-center gap-3">
            <Clock className="h-[18px] w-[18px] text-slate-500" />
            <span>All Tracks</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        </NavLink>

        <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={navItemClass}>
          <span className="flex items-center gap-3">
            <Award className="h-[18px] w-[18px] text-slate-500" />
            <span>Certificates</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        </NavLink>

        <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={navItemClass}>
          <span className="flex items-center gap-3">
            <CreditCard className="h-[18px] w-[18px] text-slate-500" />
            <span>Payments</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        </NavLink>

        <NavLink
          to="/courses/week-3-mathematics-of-meaning-semantic-search"
          onClick={() => setMobileOpen(false)}
          className={navItemClass}
        >
          <span className="flex items-center gap-3">
            <MessageSquare className="h-[18px] w-[18px] text-slate-500" />
            <span>AI Forum Track</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        </NavLink>

        <button
          type="button"
          onClick={() => setCurrency(currency === 'ETB' ? 'USD' : 'ETB')}
          className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <span className="flex items-center gap-3">
            <Globe className="h-[18px] w-[18px] text-slate-500" />
            <span>Currency</span>
          </span>
          <span className="rounded-md bg-[#EBF5FF] px-2 py-0.5 text-[11px] font-bold text-[#2563EB]">
            {currency}
          </span>
        </button>

        {user?.role === 'admin' && (
          <div className="pt-3 mt-3 border-t border-slate-100">
            <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <span className="flex items-center gap-3">
                <ShieldCheck className="h-[18px] w-[18px] text-[#E6842A]" />
                <span className="font-semibold">Admin Control</span>
              </span>
              {pendingCount > 0 ? (
                <span className="rounded-full bg-[#E6842A] px-2 py-0.5 text-[10px] font-bold text-white">
                  {pendingCount}
                </span>
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              )}
            </NavLink>
          </div>
        )}
      </nav>

      {/* Bottom Pinned: Cart/Checkout + User Profile */}
      <div className="border-t border-slate-100 p-3 space-y-2">
        <Link
          to="/courses"
          onClick={() => setMobileOpen(false)}
          className="flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <span className="flex items-center gap-3">
            <ShoppingCart className="h-[18px] w-[18px] text-slate-500" />
            <span>Browse & Buy</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </Link>

        {user ? (
          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5 border border-slate-100">
            <img
              src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=E6842A&color=fff`}
              alt={user.name}
              className="h-9 w-9 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            </div>
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-[#E6842A] transition-colors"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center rounded-lg bg-[#E6842A] py-2 text-xs font-semibold text-white hover:bg-[#D4731A]"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8FA]">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-[248px] lg:flex-col border-r border-slate-200 bg-white no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full shadow-2xl border-r border-slate-200">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-[248px] min-w-0">
        {/* Announcement Strip */}
        {cms.announcement?.enabled && cms.announcement.message && (
          <div className="border-b border-[#F3D5B5] bg-[#FFF7ED] px-4 py-1.5 text-center text-xs text-[#9A4A0B] no-print">
            <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 flex-wrap">
              <Sparkles className="h-3.5 w-3.5 text-[#E6842A] shrink-0" />
              <span>{cms.announcement.message}</span>
              {cms.announcement.linkLabel && cms.announcement.linkUrl && (
                <Link to={cms.announcement.linkUrl} className="font-bold underline underline-offset-2 hover:text-[#D4731A]">
                  {cms.announcement.linkLabel}
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur-md no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-[13px] min-w-0">
              {renderBreadcrumb()}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/courses/week-2-chatgpt-clone-backend-frontend"
              className="hidden sm:inline-flex rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-[#E6842A] transition-colors"
              title="AI Chatbot Track"
            >
              <MessageSquare className="h-[18px] w-[18px]" />
            </Link>
            <Link
              to="/courses"
              className="hidden sm:inline-flex rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-[#E6842A] transition-colors"
              title="Explore All Courses"
            >
              <Rocket className="h-[18px] w-[18px]" />
            </Link>
            <button
              onClick={() => setCurrency(currency === 'ETB' ? 'USD' : 'ETB')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-[#E6842A] hover:text-[#E6842A] transition-colors"
              title="Switch currency"
            >
              {currency}
            </button>

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            {user ? (
              <div className="flex items-center gap-2.5">
                <Link to="/dashboard" className="flex items-center gap-2">
                  <img
                    src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=E6842A&color=fff`}
                    alt={user.name}
                    className="h-8 w-8 rounded-full object-cover border border-slate-200"
                  />
                  <div className="hidden md:flex flex-col leading-tight text-left">
                    <span className="text-[12.5px] font-bold text-slate-800">{user.name}</span>
                    <span className="text-[10.5px] text-slate-400">{user.role === 'admin' ? 'Administrator' : 'Student'}</span>
                  </div>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="hidden sm:inline-flex rounded-lg p-1.5 text-[#E6842A] hover:bg-[#FFF3E6] transition-colors"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6842A] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#D4731A] transition-colors"
              >
                <UserIcon className="h-3.5 w-3.5" />
                Sign In
              </Link>
            )}
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full">
          {children}
        </main>

        {/* Dark Charcoal Evangadi-style Footer */}
        <footer className="mt-12 bg-[#23272E] text-slate-300 no-print">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-5 sm:flex-row">
            <Link to="/" className="flex items-center gap-2">
              <svg viewBox="0 0 36 32" className="h-5 w-5" aria-hidden="true">
                <path d="M2 6h14v4H6v4h8v4H6v4h10v4H2V6z" fill="#FFFFFF" />
                <path d="M19 6h4.5l5 13L33 6h3l-7 20h-3L19 6z" fill="#E6842A" />
              </svg>
              <span className="font-display text-sm font-bold tracking-wide text-white uppercase">
                {cms.siteName}
              </span>
            </Link>

            <div className="flex items-center gap-4 text-xs text-slate-400">
              <span>User Agreement</span>
              <span className="text-slate-600">|</span>
              <span>Privacy Policy</span>
              <span className="text-slate-600 hidden sm:inline">|</span>
              <span className="hidden sm:inline">{cms.contactEmail}</span>
            </div>

            <div className="text-[11px] text-slate-400">
              Chapa & Telebirr Enabled • Gemini AI
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
