import React, { useState } from 'react';
import { Save, Plus, Trash2, Tag, Megaphone, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CMSSettings, Coupon } from '../../types';

export function AdminCMSTab() {
  const { cms, courses, coupons, apiFetch, refresh, notify } = useApp();
  const [draft, setDraft] = useState<CMSSettings>(structuredClone(cms));
  const [saving, setSaving] = useState(false);

  const [newCoupon, setNewCoupon] = useState({ code: '', type: 'percent' as 'percent' | 'fixed', value: 15, maxUses: 100, expiresAt: '2027-12-31' });

  const saveCms = async () => {
    setSaving(true);
    try {
      await apiFetch('/api/admin/cms', {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      await refresh();
      notify('Site CMS settings updated live!');
    } catch (err: any) {
      notify(err.message || 'Failed to save CMS', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleFeatured = (courseId: string) => {
    const exists = draft.featuredCourseIds.includes(courseId);
    setDraft({
      ...draft,
      featuredCourseIds: exists
        ? draft.featuredCourseIds.filter((id) => id !== courseId)
        : [...draft.featuredCourseIds, courseId],
    });
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    try {
      await apiFetch('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify(newCoupon),
      });
      setNewCoupon({ code: '', type: 'percent', value: 15, maxUses: 100, expiresAt: '2027-12-31' });
      await refresh();
      notify('Promo code created!');
    } catch (err: any) {
      notify(err.message || 'Coupon creation failed', 'error');
    }
  };

  const toggleCoupon = async (cpn: Coupon) => {
    await apiFetch(`/api/admin/coupons/${cpn.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: !cpn.active }),
    });
    await refresh();
  };

  const deleteCoupon = async (cpn: Coupon) => {
    await apiFetch(`/api/admin/coupons/${cpn.id}`, { method: 'DELETE' });
    await refresh();
    notify(`Deleted coupon ${cpn.code}`, 'info');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Site & Content Control (CMS)</h2>
          <p className="text-sm text-slate-400">Edit branding, hero banner, announcements, featured courses, contact links, and promo codes without touching code.</p>
        </div>
        <button
          onClick={saveCms}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save CMS Changes'}
        </button>
      </div>

      {/* Branding & Hero */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">Branding & Identity</h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs text-slate-400">Site Name</label>
              <input value={draft.siteName} onChange={(e) => setDraft({ ...draft, siteName: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Logo Initials</label>
              <input value={draft.logoText} onChange={(e) => setDraft({ ...draft, logoText: e.target.value })} maxLength={3} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white uppercase" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Custom Logo Image URL (optional)</label>
            <input value={draft.logoUrl || ''} onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })} placeholder="https://..." className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Footer Tagline</label>
            <textarea rows={2} value={draft.siteTagline} onChange={(e) => setDraft({ ...draft, siteTagline: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-sm text-white" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Contact Email</label>
              <input value={draft.contactEmail} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Contact Phone</label>
              <input value={draft.contactPhone} onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">Homepage Hero Banner</h3>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Badge Text</label>
            <input value={draft.heroBadge} onChange={(e) => setDraft({ ...draft, heroBadge: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Hero Title</label>
            <input value={draft.heroTitle} onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Hero Subtitle</label>
            <textarea rows={3} value={draft.heroSubtitle} onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-sm text-white" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Primary CTA</label>
              <input value={draft.heroPrimaryCta} onChange={(e) => setDraft({ ...draft, heroPrimaryCta: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Secondary CTA</label>
              <input value={draft.heroSecondaryCta} onChange={(e) => setDraft({ ...draft, heroSecondaryCta: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Global Announcement Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-indigo-400" />
            Global Announcement Banner
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.announcement.enabled}
              onChange={(e) => setDraft({ ...draft, announcement: { ...draft.announcement, enabled: e.target.checked } })}
              className="accent-indigo-600"
            />
            Enabled
          </label>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            value={draft.announcement.message}
            onChange={(e) => setDraft({ ...draft, announcement: { ...draft.announcement, message: e.target.value } })}
            className="sm:col-span-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            placeholder="Announcement message"
          />
          <input
            value={draft.announcement.linkLabel || ''}
            onChange={(e) => setDraft({ ...draft, announcement: { ...draft.announcement, linkLabel: e.target.value } })}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            placeholder="Link text"
          />
          <select
            value={draft.announcement.variant}
            onChange={(e) => setDraft({ ...draft, announcement: { ...draft.announcement, variant: e.target.value as any } })}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="indigo">Indigo</option>
            <option value="emerald">Emerald</option>
            <option value="amber">Amber</option>
          </select>
        </div>
      </div>

      {/* Featured Courses Selector */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          Featured Courses on Homepage
        </h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => {
            const selected = draft.featuredCourseIds.includes(c.id);
            return (
              <label key={c.id} className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${selected ? 'border-indigo-500/60 bg-indigo-500/10' : 'border-slate-800 bg-slate-950/60'}`}>
                <input type="checkbox" checked={selected} onChange={() => toggleFeatured(c.id)} className="accent-indigo-600" />
                <span className="text-xs font-medium text-white truncate">{c.title}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Promo Codes / Coupons */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
          <Tag className="h-4 w-4 text-emerald-400" />
          Discount Coupons & Promo Codes
        </h3>

        <form onSubmit={createCoupon} className="grid grid-cols-2 gap-3 sm:grid-cols-6 items-end">
          <div className="col-span-2 sm:col-span-2">
            <label className="mb-1 block text-[11px] text-slate-400">Code</label>
            <input value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} placeholder="SUMMER25" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white uppercase" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Type</label>
            <select value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as any })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white">
              <option value="percent">% Off</option>
              <option value="fixed">Fixed ETB</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Value</label>
            <input type="number" min={1} value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Max Uses</label>
            <input type="number" min={1} value={newCoupon.maxUses} onChange={(e) => setNewCoupon({ ...newCoupon, maxUses: Number(e.target.value) })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
          </div>
          <button type="submit" className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-500">
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>

        <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60">
          {coupons.map((cpn) => (
            <div key={cpn.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-indigo-300">{cpn.code}</span>
                <span className="text-slate-300">
                  {cpn.type === 'percent' ? `${cpn.value}% OFF` : `${cpn.value} ETB OFF`}
                </span>
                <span className="text-slate-500">{cpn.usedCount}/{cpn.maxUses} used</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleCoupon(cpn)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${cpn.active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}
                >
                  {cpn.active ? 'Active' : 'Paused'}
                </button>
                <button onClick={() => deleteCoupon(cpn)} className="text-rose-400 hover:text-rose-300">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
