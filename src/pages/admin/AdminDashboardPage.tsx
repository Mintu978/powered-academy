import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  BookOpen,
  Users,
  Settings2,
  CreditCard,
  TrendingUp,
  Clock,
  Activity,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { StatusBadge } from '../../components/StatusBadge';
import { AdminPurchasesTab } from './AdminPurchasesTab';
import { AdminCoursesTab } from './AdminCoursesTab';
import { AdminUsersTab } from './AdminUsersTab';
import { AdminCMSTab } from './AdminCMSTab';
import { AdminPaymentsTab } from './AdminPaymentsTab';

type AdminTab = 'overview' | 'purchases' | 'courses' | 'users' | 'cms' | 'payments';

export function AdminDashboardPage() {
  const { user, courses, users, purchaseRequests, activityLogs, currency, payment } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-400 mb-3" />
          <h1 className="font-display text-xl font-bold text-white">Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-300">
            Please sign in with an administrator account to access the control panel.
          </p>
          <Link to="/login?redirect=/admin" className="mt-5 inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white">
            Sign In as Admin
          </Link>
        </div>
      </div>
    );
  }

  const rate = payment.exchangeRateETBPerUSD || 120;
  const totalRevenue = useMemo(() => {
    return purchaseRequests
      .filter((p) => p.status === 'Approved')
      .reduce((sum, p) => {
        if (p.currency === currency) return sum + p.finalAmount;
        return sum + (currency === 'ETB' ? p.finalAmount * rate : p.finalAmount / rate);
      }, 0);
  }, [purchaseRequests, currency, rate]);

  const pendingRequests = purchaseRequests.filter((p) => p.status === 'Pending');
  const activeStudents = users.filter((u) => u.role === 'student' && u.status === 'active').length;
  const publishedCourses = courses.filter((c) => c.isPublished).length;

  const chartData = useMemo(() => {
    return courses.map((c) => ({
      name: c.title.split(':')[0].split(' ').slice(0, 2).join(' '),
      students: c.enrolledCount,
    }));
  }, [courses]);

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Analytics Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'purchases', label: 'Purchase Requests', icon: <Receipt className="h-4 w-4" />, badge: pendingRequests.length },
    { id: 'courses', label: 'Courses & Builder', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'users', label: 'Users & Access', icon: <Users className="h-4 w-4" /> },
    { id: 'cms', label: 'Site CMS & Coupons', icon: <Settings2 className="h-4 w-4" /> },
    { id: 'payments', label: 'Payment Settings', icon: <CreditCard className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Admin Sidebar */}
        <aside className="w-full lg:w-64 shrink-0">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3 lg:sticky lg:top-24 space-y-1">
            <p className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-widest text-indigo-400">
              Admin Control
            </p>
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                  tab === item.id
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.icon}
                <span className="flex-1">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    tab === item.id ? 'bg-white text-indigo-700' : 'bg-amber-500 text-slate-950'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </aside>

        {/* Tab Workspace */}
        <main className="flex-1 min-w-0">
          {tab === 'overview' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Analytics Overview</h1>
                <p className="mt-1 text-sm text-slate-400">Full real-time control over revenue, student enrollments, purchases, content, and Chapa payments.</p>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Approved Revenue</span>
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-white">
                    {formatCurrency(totalRevenue, currency)}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-400">Across approved requests</p>
                </div>

                <button onClick={() => setTab('purchases')} className="text-left rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 hover:bg-amber-500/10 transition-colors">
                  <div className="flex items-center justify-between text-xs text-amber-300">
                    <span>Pending Requests</span>
                    <Clock className="h-4 w-4" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-white">{pendingRequests.length}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-amber-300">
                    Review queue <ArrowRight className="h-3 w-3" />
                  </p>
                </button>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Active Students</span>
                    <Users className="h-4 w-4 text-indigo-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-white">{activeStudents}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{users.length} total accounts</p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Published Courses</span>
                    <BookOpen className="h-4 w-4 text-violet-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-white">{publishedCourses}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{courses.length} total courses</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                {/* Enrollment Chart */}
                <div className="xl:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                  <h2 className="font-display text-base font-bold text-white mb-4">Enrollments by Course</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                        <YAxis stroke="#94a3b8" fontSize={11} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', fontSize: '12px' }}
                        />
                        <Bar dataKey="students" fill="#6366f1" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Activity Feed */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="h-4 w-4 text-indigo-400" />
                    <h2 className="font-display text-base font-bold text-white">Recent Activity</h2>
                  </div>
                  <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
                    {activityLogs.slice(0, 10).map((log) => (
                      <li key={log.id} className="border-l-2 border-indigo-500/40 pl-3 text-xs">
                        <p className="text-slate-200 leading-snug">{log.message}</p>
                        <p className="mt-0.5 text-[10px] text-slate-500">{formatDateTime(log.createdAt)}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Pending Quick Queue */}
              {pendingRequests.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-base font-bold text-white">Pending Purchase Queue</h2>
                    <button onClick={() => setTab('purchases')} className="text-xs font-semibold text-indigo-400 hover:underline">
                      Open Full Queue →
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {pendingRequests.slice(0, 4).map((pr) => (
                      <div key={pr.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs">
                        <div>
                          <span className="font-semibold text-white">{pr.userName}</span>
                          <span className="text-slate-400"> • {pr.courseTitle}</span>
                          <span className="ml-2 font-mono text-indigo-300">{pr.txRef}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-white">{formatCurrency(pr.finalAmount, pr.currency)}</span>
                          <StatusBadge status={pr.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'purchases' && <AdminPurchasesTab />}
          {tab === 'courses' && <AdminCoursesTab />}
          {tab === 'users' && <AdminUsersTab />}
          {tab === 'cms' && <AdminCMSTab />}
          {tab === 'payments' && <AdminPaymentsTab />}
        </main>
      </div>
    </div>
  );
}
