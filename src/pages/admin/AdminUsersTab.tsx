import React, { useState } from 'react';
import { Search, Shield, ShieldOff, BookPlus, X } from 'lucide-react';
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
      await apiFetch(`/api/admin/users/${target.id}`, { method: 'PUT', body: JSON.stringify(patch) });
      await refresh();
      notify(`Updated ${target.name}.`);
    } catch (err: any) { notify(err.message || 'Update failed', 'error'); }
  };

  const toggleEnrollment = async (userId: string, courseId: string, enrolled: boolean) => {
    try {
      if (enrolled) {
        await apiFetch(`/api/admin/users/${userId}/enroll/${courseId}`, { method: 'DELETE' });
        notify('User unenrolled.', 'info');
      } else {
        await apiFetch(`/api/admin/users/${userId}/enroll`, { method: 'POST', body: JSON.stringify({ courseId }) });
        notify('Course unlocked for user!');
      }
      await refresh();
    } catch (err: any) { notify(err.message || 'Action failed', 'error'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email..." className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-[#E6842A] focus:outline-none" />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'student', 'admin'] as const).map((r) => (
            <button key={r} onClick={() => setRoleFilter(r)} className={`rounded-lg px-3.5 py-1.5 text-xs font-bold capitalize ${roleFilter === r ? 'bg-[#E6842A] text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>{r}</button>
          ))}
        </div>
      </div>

      <div className="ev-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Enrolled</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((u) => {
              const enrolledCount = enrollments.filter((e) => e.userId === u.id).length;
              const isSelf = currentUser?.id === u.id;
              return (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><img src={u.avatarUrl} alt={u.name} className="h-8 w-8 rounded-full border border-slate-200" /><div><p className="font-bold text-slate-900 text-xs">{u.name} {isSelf && <span className="text-[#D4731A]">(You)</span>}</p><p className="text-[11px] text-slate-500">{u.email}</p></div></div></td>
                  <td className="px-4 py-3"><span className={`rounded px-2 py-0.5 text-[10.5px] font-bold uppercase ${u.role === 'admin' ? 'bg-[#FFF3E6] text-[#D4731A]' : 'bg-slate-100 text-slate-600'}`}>{u.role}</span></td>
                  <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
                  <td className="px-4 py-3 text-xs text-slate-600">{enrolledCount} courses</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button onClick={() => setManagingUser(u)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><BookPlus className="h-3.5 w-3.5 text-[#E6842A]" /> Courses</button>
                      {!isSelf && (
                        <>
                          <button onClick={() => updateUser(u, { role: u.role === 'admin' ? 'student' : 'admin' })} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-[#D4731A]" title="Toggle Role">{u.role === 'admin' ? <ShieldOff className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}</button>
                          <button onClick={() => updateUser(u, { status: u.status === 'active' ? 'suspended' : 'active' })} className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${u.status === 'active' ? 'border border-rose-200 bg-rose-50 text-rose-700' : 'border border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{u.status === 'active' ? 'Suspend' : 'Reactivate'}</button>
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

      {managingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs" onClick={() => setManagingUser(null)}>
          <div className="ev-card w-full max-w-lg p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div><h3 className="font-display text-lg font-bold text-slate-900">Manage Enrollments</h3><p className="text-xs text-slate-500">{managingUser.name}</p></div>
              <button onClick={() => setManagingUser(null)} className="text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></button>
            </div>
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/40">
              {courses.map((course) => {
                const isEnr = enrollments.some((e) => e.userId === managingUser.id && e.courseId === course.id);
                return (
                  <li key={course.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="text-xs font-semibold text-slate-800 truncate">{course.title}</span>
                    <button onClick={() => toggleEnrollment(managingUser.id, course.id, isEnr)} className={`shrink-0 rounded-lg px-3 py-1 text-xs font-bold ${isEnr ? 'border border-rose-200 bg-rose-50 text-rose-700' : 'bg-emerald-600 text-white'}`}>{isEnr ? 'Unenroll' : 'Enroll'}</button>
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
