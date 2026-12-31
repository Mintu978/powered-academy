import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Eye, Search, ShieldCheck, ExternalLink, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { PurchaseRequest, PurchaseStatus } from '../../types';

export function AdminPurchasesTab() {
  const { purchaseRequests, apiFetch, refresh, notify } = useApp();
  const [statusFilter, setStatusFilter] = useState<'All' | PurchaseStatus>('All');
  const [search, setSearch] = useState('');
  const [inspecting, setInspecting] = useState<PurchaseRequest | null>(null);
  const [rejecting, setRejecting] = useState<PurchaseRequest | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchaseRequests.filter((pr) => {
      if (statusFilter !== 'All' && pr.status !== statusFilter) return false;
      if (q && !`${pr.userName} ${pr.userEmail} ${pr.courseTitle} ${pr.txRef}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [purchaseRequests, statusFilter, search]);

  const handleApprove = async (pr: PurchaseRequest) => {
    setBusyId(pr.id);
    try {
      await apiFetch(`/api/admin/purchase-requests/${pr.id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ note: 'Approved by admin. Course unlocked.' }),
      });
      await refresh();
      notify(`Approved ${pr.txRef} — course unlocked for ${pr.userName}!`);
      setInspecting(null);
    } catch (err: any) {
      notify(err.message || 'Approval failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    if (!rejecting) return;
    setBusyId(rejecting.id);
    try {
      await apiFetch(`/api/admin/purchase-requests/${rejecting.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ note: rejectNote.trim() || 'Payment could not be verified.' }),
      });
      await refresh();
      notify(`Rejected ${rejecting.txRef}.`, 'info');
      setRejecting(null);
      setRejectNote('');
      setInspecting(null);
    } catch (err: any) {
      notify(err.message || 'Rejection failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyChapa = async (pr: PurchaseRequest) => {
    setBusyId(pr.id);
    try {
      const res = await apiFetch(`/api/payments/chapa/verify/${encodeURIComponent(pr.txRef)}`, {
        method: 'POST',
        body: JSON.stringify({ channel: 'Admin re-verify' }),
      });
      await refresh();
      notify(res.verified ? `Chapa ref ${pr.txRef} verified!` : 'Not confirmed yet.', res.verified ? 'success' : 'error');
      setInspecting(res.purchaseRequest);
    } catch (err: any) {
      notify(err.message || 'Verify failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const counts = {
    All: purchaseRequests.length,
    Pending: purchaseRequests.filter((p) => p.status === 'Pending').length,
    Approved: purchaseRequests.filter((p) => p.status === 'Approved').length,
    Rejected: purchaseRequests.filter((p) => p.status === 'Rejected').length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                statusFilter === st ? 'bg-[#E6842A] text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${statusFilter === st ? 'bg-white/25' : 'bg-slate-100 text-slate-500'}`}>
                {counts[st]}
              </span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student, txRef, course..." className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-[#E6842A] focus:outline-none" />
        </div>
      </div>

      <div className="ev-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Course</th>
              <th className="px-4 py-3">Method & Ref</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">No purchase requests found.</td></tr>
            ) : (
              filtered.map((pr) => (
                <tr key={pr.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900 text-xs">{pr.userName}</p>
                    <p className="text-[11px] text-slate-500">{pr.userEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700 max-w-[190px] truncate">{pr.courseTitle}</td>
                  <td className="px-4 py-3">
                    <p className="text-[10.5px] uppercase font-bold text-slate-500">
                      {pr.paymentMethod.replace('_', ' ')}
                      {pr.chapaVerified && <span className="ml-1 text-emerald-600">• Verified</span>}
                    </p>
                    <p className="font-mono text-xs text-[#2563EB]">{pr.txRef}</p>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900 text-xs whitespace-nowrap">{formatCurrency(pr.finalAmount, pr.currency)}</td>
                  <td className="px-4 py-3"><StatusBadge status={pr.status} /></td>
                  <td className="px-4 py-3 text-[11px] text-slate-500 whitespace-nowrap">{formatDateTime(pr.createdAt)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button onClick={() => setInspecting(pr)} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-slate-900" title="View proof"><Eye className="h-3.5 w-3.5" /></button>
                      {pr.status !== 'Approved' && (
                        <button onClick={() => handleApprove(pr)} disabled={busyId === pr.id} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {pr.status === 'Pending' && (
                        <button onClick={() => { setRejecting(pr); setRejectNote(''); }} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100">
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {inspecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs" onClick={() => setInspecting(null)}>
          <div className="ev-card w-full max-w-lg p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">Payment Proof Details</h3>
                <p className="font-mono text-xs text-[#2563EB]">{inspecting.txRef}</p>
              </div>
              <button onClick={() => setInspecting(null)} className="text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <div><span className="text-slate-400 block">Student</span><strong className="text-slate-900">{inspecting.userName}</strong></div>
              <div><span className="text-slate-400 block">Status</span><StatusBadge status={inspecting.status} /></div>
              <div><span className="text-slate-400 block">Course</span><strong className="text-slate-900">{inspecting.courseTitle}</strong></div>
              <div><span className="text-slate-400 block">Amount</span><strong className="text-emerald-700">{formatCurrency(inspecting.finalAmount, inspecting.currency)}</strong></div>
            </div>
            {inspecting.proofNote && <p className="text-xs text-slate-600 rounded-lg border border-slate-200 p-3 bg-white">{inspecting.proofNote}</p>}
            {inspecting.receiptUrl && (
              inspecting.receiptUrl.endsWith('.pdf') ? (
                <a href={inspecting.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D4731A] underline"><ExternalLink className="h-3.5 w-3.5" /> Open PDF Receipt</a>
              ) : (
                <img src={inspecting.receiptUrl} alt="Receipt" className="max-h-60 w-full rounded-xl border border-slate-200 object-contain bg-slate-50" />
              )
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              {inspecting.paymentMethod === 'chapa' && (
                <button onClick={() => handleVerifyChapa(inspecting)} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
                  <ShieldCheck className="h-4 w-4" /> Verify Chapa Ref
                </button>
              )}
              {inspecting.status !== 'Approved' && (
                <button onClick={() => handleApprove(inspecting)} className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700">Approve & Unlock</button>
              )}
              {inspecting.status === 'Pending' && (
                <button onClick={() => { setRejecting(inspecting); setRejectNote(''); }} className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700">Reject</button>
              )}
            </div>
          </div>
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="ev-card w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-slate-900">Reject Purchase Request</h3>
            <textarea rows={3} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Optional reason shown to student..." className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-rose-500 focus:outline-none" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setRejecting(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button>
              <button onClick={handleReject} className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700">Confirm Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
