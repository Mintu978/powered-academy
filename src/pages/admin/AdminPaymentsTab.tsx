import React, { useState } from 'react';
import { Save, CreditCard, Copy, Check, ShieldCheck, Building2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PaymentSettings } from '../../types';

export function AdminPaymentsTab() {
  const { payment, chapaGatewayConfigured, apiFetch, refresh, notify } = useApp();
  const [draft, setDraft] = useState<PaymentSettings>(structuredClone(payment));
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const webhookUrl = `${window.location.origin}/api/payments/chapa/webhook`;

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiFetch('/api/admin/payment-settings', { method: 'PUT', body: JSON.stringify(draft) });
      await refresh();
      notify('Payment settings saved!');
    } catch (err: any) { notify(err.message || 'Save failed', 'error'); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Configure currency, Chapa test/live keys, webhook URL, and manual Telebirr/bank details.</p>
        <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6842A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D4731A]"><Save className="h-4 w-4" />{saving ? 'Saving...' : 'Save Settings'}</button>
      </div>

      <div className="ev-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2"><CreditCard className="h-4 w-4 text-emerald-600" /> Chapa Payment Gateway</h3>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${chapaGatewayConfigured ? 'bg-emerald-50 text-emerald-700' : 'bg-[#FFF3E6] text-[#9A4A0B]'}`}>
            <ShieldCheck className="h-3.5 w-3.5" />
            {chapaGatewayConfigured ? 'Server Secret Key Active' : 'Stub Mode (Set CHAPA_SECRET_KEY in .env)'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div><label className="mb-1 block text-xs text-slate-500">Mode</label><select value={draft.chapaMode} onChange={(e) => setDraft({ ...draft, chapaMode: e.target.value as 'test' | 'live' })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"><option value="test">Test / Sandbox</option><option value="live">Live Production</option></select></div>
          <div><label className="mb-1 block text-xs text-slate-500">Default Currency</label><select value={draft.defaultCurrency} onChange={(e) => setDraft({ ...draft, defaultCurrency: e.target.value as 'ETB' | 'USD' })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"><option value="ETB">ETB</option><option value="USD">USD</option></select></div>
          <div><label className="mb-1 block text-xs text-slate-500">ETB per 1 USD</label><input type="number" value={draft.exchangeRateETBPerUSD} onChange={(e) => setDraft({ ...draft, exchangeRateETBPerUSD: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><label className="mb-1 block text-xs text-slate-500">Chapa Public Key</label><input value={draft.chapaPublicKey} onChange={(e) => setDraft({ ...draft, chapaPublicKey: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-emerald-700" /></div>
          <div><label className="mb-1 block text-xs text-slate-500">Chapa Secret Key Ref</label><input type="password" value={draft.chapaSecretKeyPlaceholder || ''} onChange={(e) => setDraft({ ...draft, chapaSecretKeyPlaceholder: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700" /></div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-center gap-2">
          <code className="flex-1 truncate font-mono text-xs text-[#2563EB]">{webhookUrl}</code>
          <button type="button" onClick={() => { navigator.clipboard.writeText(webhookUrl); setCopied(true); setTimeout(() => setCopied(false), 1800); }} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 cursor-pointer">
          <input type="checkbox" checked={draft.autoApproveVerifiedChapa} onChange={(e) => setDraft({ ...draft, autoApproveVerifiedChapa: e.target.checked })} className="mt-0.5 accent-emerald-600" />
          <div><p className="text-xs font-bold text-slate-900">Auto-approve verified Chapa payments</p><p className="text-[11px] text-slate-500">When off, verified Chapa payments remain Pending for manual admin review.</p></div>
        </label>
      </div>

      <div className="ev-card p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2"><Building2 className="h-4 w-4 text-[#E6842A]" /> Manual Transfer Instructions</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><label className="mb-1 block text-xs text-slate-500">Telebirr Number</label><input value={draft.manualInstructions.telebirrNumber} onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, telebirrNumber: e.target.value } })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-900" /></div>
          <div><label className="mb-1 block text-xs text-slate-500">Telebirr Name</label><input value={draft.manualInstructions.telebirrName} onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, telebirrName: e.target.value } })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
          <div><label className="mb-1 block text-xs text-slate-500">CBE Account</label><input value={draft.manualInstructions.cbeAccount} onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, cbeAccount: e.target.value } })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-900" /></div>
          <div><label className="mb-1 block text-xs text-slate-500">CBE Name</label><input value={draft.manualInstructions.cbeName} onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, cbeName: e.target.value } })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
        </div>
        <textarea rows={2} value={draft.manualInstructions.instructionsNote} onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, instructionsNote: e.target.value } })} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-900" />
      </div>
    </div>
  );
}
