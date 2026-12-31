import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Award, Clock, Play, ArrowRight, Receipt, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { countLessons, formatCurrency, formatDateTime } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';

export function DashboardPage() {
  const { user, courses, enrollments, purchaseRequests } = useApp();

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="ev-card p-8">
          <h1 className="font-display text-xl font-bold text-slate-900">Sign in to view My Learning</h1>
          <Link to="/login?redirect=/dashboard" className="mt-5 inline-block rounded-lg bg-[#E6842A] px-6 py-2.5 text-sm font-bold text-white">
            Log In
          </Link>
        </div>
      </div>
    );
  }

  const myEnrollments = enrollments.filter((e) => e.userId === user.id);
  const myRequests = purchaseRequests.filter((p) => p.userId === user.id);
  const pendingRequests = myRequests.filter((p) => p.status === 'Pending');
  const completedLessons = myEnrollments.reduce((acc, e) => acc + (e.completedLessonIds?.length || 0), 0);
  const certificatesEarned = myEnrollments.filter((e) => e.certificateId).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            My Learning
          </h1>
          <span className="ev-pill-sky rounded-md px-2.5 py-1 text-xs font-semibold">
            Welcome back, {user.name.split(' ')[0]}
          </span>
        </div>
        <Link
          to="/courses"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E6842A] px-4 py-2 text-xs font-bold text-white hover:bg-[#D4731A]"
        >
          Browse Courses
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Enrolled Courses', value: myEnrollments.length, icon: <BookOpen className="h-5 w-5 text-[#E6842A]" />, bg: 'bg-[#FFF3E6]' },
          { label: 'Lessons Completed', value: completedLessons, icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />, bg: 'bg-emerald-50' },
          { label: 'Certificates Earned', value: certificatesEarned, icon: <Award className="h-5 w-5 text-amber-600" />, bg: 'bg-amber-50' },
          { label: 'Pending Requests', value: pendingRequests.length, icon: <Clock className="h-5 w-5 text-blue-600" />, bg: 'bg-[#EBF5FF]' },
        ].map((kpi) => (
          <div key={kpi.label} className="ev-card p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">{kpi.value}</p>
            </div>
            <div className={`rounded-xl p-2.5 ${kpi.bg}`}>{kpi.icon}</div>
          </div>
        ))}
      </div>

      {/* Enrolled Courses */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-extrabold text-slate-900">Enrolled Courses</h2>
        {myEnrollments.length === 0 ? (
          <div className="ev-card p-12 text-center border-dashed">
            <p className="font-display text-base font-bold text-slate-900">No enrolled courses yet</p>
            <p className="mt-1 text-xs text-slate-500">Start with our free Orientation track or enroll using Chapa / Telebirr.</p>
            <Link to="/courses" className="mt-4 inline-flex rounded-lg bg-[#E6842A] px-5 py-2 text-xs font-bold text-white">
              Explore Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {myEnrollments.map((enr) => {
              const course = courses.find((c) => c.id === enr.courseId);
              if (!course) return null;
              const total = countLessons(course);
              const done = enr.completedLessonIds?.length || 0;
              const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

              return (
                <div key={enr.id} className="ev-card overflow-hidden flex flex-col">
                  <div className="relative aspect-video bg-slate-100">
                    <img src={course.thumbnailUrl} alt={course.title} className="h-full w-full object-cover" />
                    {pct === 100 && (
                      <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                        <Award className="h-3 w-3" /> Completed
                      </span>
                    )}
                  </div>
                  <div className="p-4 flex flex-1 flex-col">
                    <h3 className="font-display text-sm font-bold text-slate-900 line-clamp-2">{course.title}</h3>
                    <div className="mt-3 space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500">{done} / {total} lessons</span>
                        <span className="font-bold text-[#D4731A]">{pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${pct === 100 ? 'bg-emerald-500' : 'bg-[#E6842A]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Link
                        to={`/learn/${course.id}`}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#E6842A] py-2 text-xs font-bold text-white hover:bg-[#D4731A]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {pct > 0 ? 'Continue' : 'Start'}
                      </Link>
                      {pct === 100 && (
                        <Link
                          to={`/certificates/${course.id}`}
                          className="flex items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700 hover:bg-amber-100"
                        >
                          <Award className="h-3.5 w-3.5" />
                          Cert
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Payments / Purchase Requests */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-[#E6842A]" />
          <h2 className="font-display text-lg font-extrabold text-slate-900">Payments & Purchase Requests</h2>
        </div>

        <div className="ev-card overflow-x-auto">
          {myRequests.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No purchase requests yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Admin Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myRequests.map((pr) => (
                  <tr key={pr.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 text-xs font-semibold text-slate-900 max-w-xs truncate">{pr.courseTitle}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 capitalize">{pr.paymentMethod.replace('_', ' ')}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#2563EB]">{pr.txRef}</td>
                    <td className="px-4 py-3.5 text-xs font-bold text-slate-900 whitespace-nowrap">{formatCurrency(pr.finalAmount, pr.currency)}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={pr.status} /></td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">{formatDateTime(pr.createdAt)}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 max-w-xs">
                      {pr.adminNote || (pr.status === 'Pending' ? 'Awaiting review' : '—')}
                      {pr.status === 'Rejected' && (
                        <Link to={`/checkout/${pr.courseId}`} className="ml-2 font-bold text-[#D4731A] hover:underline">
                          Retry
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
