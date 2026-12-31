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
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
          <h1 className="font-display text-xl font-bold text-white">Sign in to view My Learning</h1>
          <Link to="/login?redirect=/dashboard" className="mt-5 inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white">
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
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">My Learning</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-400">Track your enrolled courses, lesson progress, purchase requests, and certificates.</p>
        </div>
        <Link
          to="/courses"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
        >
          Browse More Courses
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Enrolled Courses', value: myEnrollments.length, icon: <BookOpen className="h-5 w-5 text-indigo-400" /> },
          { label: 'Lessons Completed', value: completedLessons, icon: <CheckCircle2 className="h-5 w-5 text-emerald-400" /> },
          { label: 'Certificates Earned', value: certificatesEarned, icon: <Award className="h-5 w-5 text-amber-400" /> },
          { label: 'Pending Requests', value: pendingRequests.length, icon: <Clock className="h-5 w-5 text-amber-300" /> },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
              {kpi.icon}
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-white">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Enrolled Courses */}
      <section>
        <h2 className="font-display text-xl font-bold text-white mb-5">Enrolled Courses</h2>
        {myEnrollments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 p-12 text-center">
            <p className="font-display text-lg font-bold text-white">You haven't enrolled in any courses yet</p>
            <p className="mt-1 text-sm text-slate-400">Start with our free Phase 4 Orientation track or browse the full catalog.</p>
            <Link to="/courses" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white">
              Explore Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {myEnrollments.map((enr) => {
              const course = courses.find((c) => c.id === enr.courseId);
              if (!course) return null;
              const total = countLessons(course);
              const done = enr.completedLessonIds?.length || 0;
              const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

              return (
                <div key={enr.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/50">
                  <div className="relative aspect-video bg-slate-950">
                    <img src={course.thumbnailUrl} alt={course.title} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
                    {pct === 100 && (
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                        <Award className="h-3 w-3" />
                        Completed
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-base font-bold text-white line-clamp-2">{course.title}</h3>
                    <div className="mt-4 space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">{done} / {total} lessons</span>
                        <span className="font-semibold text-indigo-300">{pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${pct === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex gap-2">
                      <Link
                        to={`/learn/${course.id}`}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {pct > 0 ? 'Resume' : 'Start'}
                      </Link>
                      {pct === 100 && (
                        <Link
                          to={`/certificates/${course.id}`}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                        >
                          <Award className="h-3.5 w-3.5" />
                          Certificate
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

      {/* Purchase Requests History */}
      <section>
        <div className="flex items-center gap-2 mb-5">
          <Receipt className="h-5 w-5 text-indigo-400" />
          <h2 className="font-display text-xl font-bold text-white">Purchase Requests</h2>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50">
          {myRequests.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">No purchase requests yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Course</th>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5">Reference</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Admin Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {myRequests.map((pr) => (
                  <tr key={pr.id} className="hover:bg-slate-800/25">
                    <td className="px-5 py-4 font-medium text-white max-w-xs truncate">{pr.courseTitle}</td>
                    <td className="px-5 py-4 text-xs text-slate-300 capitalize">
                      {pr.paymentMethod.replace('_', ' ')}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-indigo-300">{pr.txRef}</td>
                    <td className="px-5 py-4 font-semibold text-white">{formatCurrency(pr.finalAmount, pr.currency)}</td>
                    <td className="px-5 py-4"><StatusBadge status={pr.status} /></td>
                    <td className="px-5 py-4 text-xs text-slate-400 whitespace-nowrap">{formatDateTime(pr.createdAt)}</td>
                    <td className="px-5 py-4 text-xs text-slate-400 max-w-xs">
                      {pr.adminNote || (pr.status === 'Pending' ? 'Awaiting review' : '—')}
                      {pr.status === 'Rejected' && (
                        <Link to={`/checkout/${pr.courseId}`} className="ml-2 font-semibold text-indigo-400 hover:underline">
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
