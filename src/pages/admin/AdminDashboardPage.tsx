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
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="ev-card border-rose-200 p-8">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-500 mb-3" />
          <h1 className="font-display text-xl font-bold text-slate-900">Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in with an administrator account to access the control panel.</p>
          <Link to="/login?redirect=/admin" className="mt-5 inline-block rounded-lg bg-[#E6842A] px-6 py-2.5 text-sm font-bold text-white">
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

  const chartData = useMemo(
    () =>
      courses.map((c) => ({
        name: c.title.split(':')[0].split(' ').slice(0, 2).join(' '),
        students: c.enrolledCount,
      })),
    [courses]
  );

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Analytics Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'purchases', label: 'Purchase Requests', icon: <Receipt className="h-4 w-4" />, badge: pendingRequests.length },
    { id: 'courses', label: 'Courses & Builder', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'users', label: 'Users & Access', icon: <Users className="h-4 w-4" /> },
    { id: 'cms', label: 'Site CMS & Coupons', icon: <Settings2 className="h-4 w-4" /> },
    { id: 'payments', label: 'Payment Settings', icon: <CreditCard className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
        <span className="ev-pill-sky rounded-md px-2.5 py-1 text-xs font-semibold">
          Full Platform Control
        </span>
      </div>

      {/* Clean horizontal pill tab bar */}
      <div className="ev-card p-1.5 flex flex-wrap gap-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              tab === item.id
                ? 'bg-[#E6842A] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                tab === item.id ? 'bg-white text-[#D4731A]' : 'bg-[#FCE4C8] text-[#9A4A0B]'
              }`}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="ev-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Approved Revenue</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
                {formatCurrency(totalRevenue, currency)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-emerald-600">Across approved requests</p>
            </div>

            <button onClick={() => setTab('purchases')} className="ev-card text-left border-[#F3D5B5] bg-[#FFF7ED] p-5 hover:bg-[#FCE4C8]/60 transition-colors">
              <div className="flex items-center justify-between text-xs font-semibold text-[#9A4A0B]">
                <span>Pending Requests</span>
                <Clock className="h-4 w-4" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">{pendingRequests.length}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#D4731A]">
                Review queue <ArrowRight className="h-3 w-3" />
              </p>
            </button>

            <div className="ev-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Active Students</span>
                <Users className="h-4 w-4 text-[#2563EB]" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">{activeStudents}</p>
              <p className="mt-1 text-[11px] text-slate-400">{users.length} total accounts</p>
            </div>

            <div className="ev-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Published Courses</span>
                <BookOpen className="h-4 w-4 text-[#E6842A]" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">{publishedCourses}</p>
              <p className="mt-1 text-[11px] text-slate-400">{courses.length} total tracks</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="ev-card xl:col-span-2 p-6">
              <h2 className="font-display text-base font-bold text-slate-900 mb-4">Enrollments by Course</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" stroke="#64748B" fontSize={11} />
                    <YAxis stroke="#64748B" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '10px', fontSize: '12px' }}
                    />
                    <Bar dataKey="students" fill="#E6842A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ev-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="h-4 w-4 text-[#E6842A]" />
                <h2 className="font-display text-base font-bold text-slate-900">Recent Activity</h2>
              </div>
              <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {activityLogs.slice(0, 10).map((log) => (
                  <li key={log.id} className="border-l-2 border-[#E6842A] pl-3 text-xs">
                    <p className="text-slate-700 leading-snug">{log.message}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{formatDateTime(log.createdAt)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {pendingRequests.length > 0 && (
            <div className="ev-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-slate-900">Pending Purchase Queue</h2>
                <button onClick={() => setTab('purchases')} className="text-xs font-bold text-[#D4731A] hover:underline">
                  Open Full Queue →
                </button>
              </div>
              <div className="space-y-2.5">
                {pendingRequests.slice(0, 4).map((pr) => (
                  <div key={pr.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{pr.userName}</span>
                      <span className="text-slate-500"> • {pr.courseTitle}</span>
                      <span className="ml-2 font-mono text-[#2563EB]">{pr.txRef}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-slate-900">{formatCurrency(pr.finalAmount, pr.currency)}</span>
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
    </div>
  );
}
