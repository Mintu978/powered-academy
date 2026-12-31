import React from 'react';
import { PurchaseStatus } from '../types';

export function StatusBadge({ status }: { status: PurchaseStatus | 'active' | 'suspended' | 'Published' | 'Draft' }) {
  const styles: Record<string, string> = {
    Pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    Approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    Rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    suspended: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    Published: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    Draft: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  };

  const dots: Record<string, string> = {
    Pending: 'bg-amber-400',
    Approved: 'bg-emerald-400',
    Rejected: 'bg-rose-400',
    active: 'bg-emerald-400',
    suspended: 'bg-rose-400',
    Published: 'bg-emerald-400',
    Draft: 'bg-slate-400',
  };

  const label = status === 'active' ? 'Active' : status === 'suspended' ? 'Suspended' : status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        styles[status] || styles.Draft
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status] || dots.Draft}`} />
      {label}
    </span>
  );
}
