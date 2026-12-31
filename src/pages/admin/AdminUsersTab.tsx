import React, { useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  Shield,
  ShieldOff,
  BookPlus,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge } from '../../components/StatusBadge';
import { User } from '../../types';

export function AdminUsersTab() {
  const { users, courses, enrollments, apiFetch, refresh, notify, user: currentUser } = useApp();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'admin'>('all');
  const [managingUser, setManagingUser] = useState<User | null>(null);

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && !`${u.name} ${u.email}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const updateUser = async (target: User, patch: Partial<Pick<User, 'role' | 'status'>>) => {
    try {
      await apiFetch(`/api/admin/users/${target.id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      await refresh();
      notify(`Updated ${target.name}.`);
    } catch (err: any) {
      notify(err.message || 'Update failed', 'error');
    }
  };

  const toggleEnrollment = async (userId: string, courseId: string, enrolled: boolean) => {
    try {
      if (enrolled) {
        await apiFetch(`/api/admin/users/${userId}/enroll/${courseId}`, { method: 'DELETE' });
        notify('User unenrolled from course.', 'info');
      } else {
        await apiFetch(`/api/admin/users/${userId}/enroll`, {
          method: 'POST',
          body: JSON.stringify({ courseId }),
        });
        notify('Course unlocked manually for user!');
      }
      await refresh();
    } catch (err: any) {
      notify(err.message || 'Action failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">User Management</h2>
        <p className="text-sm text-slate-400">Manage roles, suspend/reactivate accounts, and manually enroll or unenroll students.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-2 pl-9 pr-3 text-xs text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'student', 'admin'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize ${
                roleFilter === r ? 'bg-indigo-600 text-white' : 'border border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-5 py-3.5">User</th>
              <th className="px-5 py-3.5">Role</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Enrolled</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.map((u) => {
              const enrolledCount = enrollments.filter((e) => e.userId === u.id).length;
              const isSelf = currentUser?.id === u.id;
              return (
                <tr key={u.id} className="hover:bg-slate-800/25">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <img src={u.avatarUrl} alt={u.name} className="h-8 w-8 rounded-full object-cover border border-slate-700" />
                      <div>
                        <p className="font-medium text-white text-xs">{u.name} {isSelf && <span className="text-indigo-400">(You)</span>}</p>
                        <p className="text-[11px] text-slate-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase ${
                      u.role === 'admin' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-slate-800 text-slate-300'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={u.status} /></td>
                  <td className="px-5 py-3.5 text-xs text-slate-300">{enrolledCount} courses</td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => setManagingUser(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                      >
                        <BookPlus className="h-3.5 w-3.5 text-indigo-400" />
                        Courses
                      </button>
                      {!isSelf && (
                        <>
                          <button
                            onClick={() => updateUser(u, { role: u.role === 'admin' ? 'student' : 'admin' })}
                            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-indigo-300"
                            title={u.role === 'admin' ? 'Demote to Student' : 'Promote to Admin'}
                          >
                            {u.role === 'admin' ? <ShieldOff className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            onClick={() => updateUser(u, { status: u.status === 'active' ? 'suspended' : 'active' })}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                              u.status === 'active'
                                ? 'border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                                : 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                            }`}
                          >
                            {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Manual Enroll/Unenroll Modal */}
      {managingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm" onClick={() => setManagingUser(null)}>
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Manage Enrollments</h3>
                <p className="text-xs text-slate-400">{managingUser.name} ({managingUser.email})</p>
              </div>
              <button onClick={() => setManagingUser(null)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <ul className="max-h-80 divide-y divide-slate-800 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/50">
              {courses.map((course) => {
                const isEnr = enrollments.some((e) => e.userId === managingUser.id && e.courseId === course.id);
                return (
                  <li key={course.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="text-xs font-medium text-white truncate">{course.title}</span>
                    <button
                      onClick={() => toggleEnrollment(managingUser.id, course.id, isEnr)}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        isEnr
                          ? 'border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                          : 'bg-emerald-600 text-white hover:bg-emerald-500'
                      }`}
                    >
                      {isEnr ? 'Unenroll' : 'Enroll'}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
