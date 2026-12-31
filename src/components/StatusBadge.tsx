import React from 'react';
import { PurchaseStatus } from '../types';

export function StatusBadge({ status }: { status: PurchaseStatus | 'active' | 'suspended' | 'Published' | 'Draft' }) {
  const styles: Record<string, string> = {
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    suspended: 'bg-rose-50 text-rose-700 border-rose-200',
    Published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Draft: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  const dots: Record<string, string> = {
    Pending: 'bg-amber-500',
    Approved: 'bg-emerald-500',
    Rejected: 'bg-rose-500',
    active: 'bg-emerald-500',
    suspended: 'bg-rose-500',
    Published: 'bg-emerald-500',
    Draft: 'bg-slate-400',
  };

  const label = status === 'active' ? 'Active' : status === 'suspended' ? 'Suspended' : status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
        styles[status] || styles.Draft
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status] || dots.Draft}`} />
      {label}
    </span>
  );
}
