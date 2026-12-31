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
      await apiFetch('/api/admin/payment-settings', {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      await refresh();
      notify('Payment & Chapa settings saved!');
    } catch (err: any) {
      notify(err.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const copyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Payment Settings</h2>
          <p className="text-sm text-slate-400">Configure currency, Chapa test/live mode placeholder keys, and manual Telebirr/bank instructions.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Payment Settings'}
        </button>
      </div>

      {/* Chapa Gateway Config */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-400" />
            <h3 className="font-display text-base font-bold text-white">Chapa Payment Gateway</h3>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            chapaGatewayConfigured ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
          }`}>
            <ShieldCheck className="h-3.5 w-3.5" />
            {chapaGatewayConfigured ? 'Server Secret Key Detected' : 'Stub Mode (Set CHAPA_SECRET_KEY in .env for Live)'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Chapa Mode</label>
            <select
              value={draft.chapaMode}
              onChange={(e) => setDraft({ ...draft, chapaMode: e.target.value as 'test' | 'live' })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            >
              <option value="test">Test / Sandbox Mode</option>
              <option value="live">Live Production Mode</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Default Store Currency</label>
            <select
              value={draft.defaultCurrency}
              onChange={(e) => setDraft({ ...draft, defaultCurrency: e.target.value as 'ETB' | 'USD' })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            >
              <option value="ETB">ETB (Ethiopian Birr)</option>
              <option value="USD">USD (US Dollar)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">ETB per 1 USD Rate</label>
            <input
              type="number"
              value={draft.exchangeRateETBPerUSD}
              onChange={(e) => setDraft({ ...draft, exchangeRateETBPerUSD: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Chapa Public Key (Placeholder)</label>
            <input
              value={draft.chapaPublicKey}
              onChange={(e) => setDraft({ ...draft, chapaPublicKey: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-mono text-emerald-300"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Chapa Secret Key Reference (keep real key in .env)</label>
            <input
              type="password"
              value={draft.chapaSecretKeyPlaceholder || ''}
              onChange={(e) => setDraft({ ...draft, chapaSecretKeyPlaceholder: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-mono text-slate-300"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Chapa Webhook Callback URL
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate font-mono text-xs text-indigo-300">{webhookUrl}</code>
            <button
              type="button"
              onClick={copyWebhook}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4 cursor-pointer">
          <input
            type="checkbox"
            checked={draft.autoApproveVerifiedChapa}
            onChange={(e) => setDraft({ ...draft, autoApproveVerifiedChapa: e.target.checked })}
            className="mt-0.5 accent-emerald-500"
          />
          <div>
            <p className="text-sm font-semibold text-white">Auto-approve verified Chapa payments</p>
            <p className="text-xs text-slate-400">
              When disabled, verified Chapa payments stay in the Admin Purchase Requests queue as <strong>Pending</strong> until you click Approve.
            </p>
          </div>
        </label>
      </div>

      {/* Manual Payment Instructions */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-amber-400" />
          <h3 className="font-display text-base font-bold text-white">Manual Transfer Instructions (Telebirr / Bank)</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Telebirr Number</label>
            <input
              value={draft.manualInstructions.telebirrNumber}
              onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, telebirrNumber: e.target.value } })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Telebirr Account Name</label>
            <input
              value={draft.manualInstructions.telebirrName}
              onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, telebirrName: e.target.value } })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">CBE Bank Account</label>
            <input
              value={draft.manualInstructions.cbeAccount}
              onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, cbeAccount: e.target.value } })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">CBE Account Name</label>
            <input
              value={draft.manualInstructions.cbeName}
              onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, cbeName: e.target.value } })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Awash Bank Account</label>
            <input
              value={draft.manualInstructions.awashAccount}
              onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, awashAccount: e.target.value } })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Awash Account Name</label>
            <input
              value={draft.manualInstructions.awashName}
              onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, awashName: e.target.value } })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Checkout Instructions Note</label>
          <textarea
            rows={3}
            value={draft.manualInstructions.instructionsNote}
            onChange={(e) => setDraft({ ...draft, manualInstructions: { ...draft.manualInstructions, instructionsNote: e.target.value } })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
          />
        </div>
      </div>
    </div>
  );
}
