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
      if (q) {
        const hay = `${pr.userName} ${pr.userEmail} ${pr.courseTitle} ${pr.txRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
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
      notify(res.verified ? `Chapa reference ${pr.txRef} verified!` : 'Transaction not yet confirmed.', res.verified ? 'success' : 'error');
      setInspecting(res.purchaseRequest);
    } catch (err: any) {
      notify(err.message || 'Chapa verify failed', 'error');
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Purchase Requests</h2>
          <p className="text-sm text-slate-400">Review Chapa references and manual receipts. One-click approve unlocks course access immediately.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
              }`}
            >
              {st}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${statusFilter === st ? 'bg-white/20' : 'bg-slate-800 text-slate-400'}`}>
                {counts[st]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, txRef, course..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-2 pl-9 pr-3 text-xs text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3.5">Student</th>
              <th className="px-4 py-3.5">Course</th>
              <th className="px-4 py-3.5">Method & Ref</th>
              <th className="px-4 py-3.5">Amount</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">
                  No purchase requests found.
                </td>
              </tr>
            ) : (
              filtered.map((pr) => (
                <tr key={pr.id} className="hover:bg-slate-800/25">
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-white text-xs">{pr.userName}</p>
                    <p className="text-[11px] text-slate-400">{pr.userEmail}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-200 max-w-[200px] truncate">{pr.courseTitle}</td>
                  <td className="px-4 py-3.5">
                    <p className="text-[11px] uppercase font-semibold text-slate-400">
                      {pr.paymentMethod.replace('_', ' ')}
                      {pr.chapaVerified && <span className="ml-1.5 text-emerald-400">• Verified</span>}
                    </p>
                    <p className="font-mono text-xs text-indigo-300">{pr.txRef}</p>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-white text-xs whitespace-nowrap">
                    {formatCurrency(pr.finalAmount, pr.currency)}
                    {pr.couponCode && <span className="block text-[10px] text-emerald-400">{pr.couponCode}</span>}
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge status={pr.status} /></td>
                  <td className="px-4 py-3.5 text-[11px] text-slate-400 whitespace-nowrap">{formatDateTime(pr.createdAt)}</td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => setInspecting(pr)}
                        className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-white"
                        title="View payment proof"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      {pr.status !== 'Approved' && (
                        <button
                          onClick={() => handleApprove(pr)}
                          disabled={busyId === pr.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                      )}
                      {pr.status === 'Pending' && (
                        <button
                          onClick={() => {
                            setRejecting(pr);
                            setRejectNote('');
                          }}
                          disabled={busyId === pr.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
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

      {/* Inspect Proof Modal */}
      {inspecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm" onClick={() => setInspecting(null)}>
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Payment Proof Details</h3>
                <p className="font-mono text-xs text-indigo-300">{inspecting.txRef}</p>
              </div>
              <button onClick={() => setInspecting(null)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs">
              <div><span className="text-slate-500 block">Student</span><strong className="text-white">{inspecting.userName}</strong></div>
              <div><span className="text-slate-500 block">Status</span><StatusBadge status={inspecting.status} /></div>
              <div><span className="text-slate-500 block">Course</span><strong className="text-white">{inspecting.courseTitle}</strong></div>
              <div><span className="text-slate-500 block">Amount</span><strong className="text-emerald-300">{formatCurrency(inspecting.finalAmount, inspecting.currency)}</strong></div>
              <div><span className="text-slate-500 block">Method</span><span className="text-slate-200 uppercase">{inspecting.paymentMethod.replace('_', ' ')}</span></div>
              <div><span className="text-slate-500 block">Sender Name</span><span className="text-slate-200">{inspecting.senderName || inspecting.userName}</span></div>
            </div>

            {inspecting.proofNote && (
              <div className="text-xs text-slate-300 bg-slate-950/40 rounded-xl p-3 border border-slate-800">
                <span className="font-semibold text-slate-400 block mb-1">Proof / Verification Note:</span>
                {inspecting.proofNote}
              </div>
            )}

            {inspecting.receiptUrl && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Uploaded Receipt:</p>
                {inspecting.receiptUrl.endsWith('.pdf') ? (
                  <a href={inspecting.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-indigo-400 underline">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open PDF Receipt
                  </a>
                ) : (
                  <img src={inspecting.receiptUrl} alt="Payment receipt" className="max-h-64 w-full rounded-xl border border-slate-700 object-contain bg-black" />
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              {inspecting.paymentMethod === 'chapa' && (
                <button
                  onClick={() => handleVerifyChapa(inspecting)}
                  disabled={busyId === inspecting.id}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Verify Chapa Ref
                </button>
              )}
              {inspecting.status !== 'Approved' && (
                <button
                  onClick={() => handleApprove(inspecting)}
                  disabled={busyId === inspecting.id}
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  Approve & Unlock Course
                </button>
              )}
              {inspecting.status === 'Pending' && (
                <button
                  onClick={() => {
                    setRejecting(inspecting);
                    setRejectNote('');
                  }}
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  Reject
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejecting && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-lg font-bold text-white">Reject Purchase Request</h3>
            <p className="text-xs text-slate-400">
              Add an optional reason note shown to <strong>{rejecting.userName}</strong> in their dashboard.
            </p>
            <textarea
              rows={3}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="e.g. Transaction reference did not match our Telebirr statement."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white focus:border-rose-500 focus:outline-none"
            />
            <div className="flex gap-2.5 justify-end">
              <button onClick={() => setRejecting(null)} className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300">
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={busyId === rejecting.id}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
