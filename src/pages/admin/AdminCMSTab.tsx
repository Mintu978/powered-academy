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
      await apiFetch('/api/admin/cms', { method: 'PUT', body: JSON.stringify(draft) });
      await refresh();
      notify('Site CMS settings updated!');
    } catch (err: any) { notify(err.message || 'Save failed', 'error'); } finally { setSaving(false); }
  };

  const toggleFeatured = (id: string) => {
    const exists = draft.featuredCourseIds.includes(id);
    setDraft({ ...draft, featuredCourseIds: exists ? draft.featuredCourseIds.filter((x) => x !== id) : [...draft.featuredCourseIds, id] });
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    try {
      await apiFetch('/api/admin/coupons', { method: 'POST', body: JSON.stringify(newCoupon) });
      setNewCoupon({ code: '', type: 'percent', value: 15, maxUses: 100, expiresAt: '2027-12-31' });
      await refresh();
      notify('Promo code created!');
    } catch (err: any) { notify(err.message || 'Failed', 'error'); }
  };

  const toggleCoupon = async (cpn: Coupon) => { await apiFetch(`/api/admin/coupons/${cpn.id}`, { method: 'PUT', body: JSON.stringify({ active: !cpn.active }) }); await refresh(); };
  const deleteCoupon = async (cpn: Coupon) => { await apiFetch(`/api/admin/coupons/${cpn.id}`, { method: 'DELETE' }); await refresh(); notify(`Deleted ${cpn.code}`, 'info'); };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Edit site branding, hero banner, announcements, featured courses, and coupons without touching code.</p>
        <button onClick={saveCms} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6842A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D4731A] disabled:opacity-60"><Save className="h-4 w-4" />{saving ? 'Saving...' : 'Save CMS Changes'}</button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="ev-card p-5 space-y-3.5">
          <h3 className="font-display text-sm font-bold text-slate-900">Branding & Contact</h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2"><label className="mb-1 block text-xs text-slate-500">Site Name</label><input value={draft.siteName} onChange={(e) => setDraft({ ...draft, siteName: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
            <div><label className="mb-1 block text-xs text-slate-500">Logo Mark</label><input value={draft.logoText} onChange={(e) => setDraft({ ...draft, logoText: e.target.value })} maxLength={3} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm uppercase text-slate-900" /></div>
          </div>
          <div><label className="mb-1 block text-xs text-slate-500">Tagline</label><textarea rows={2} value={draft.siteTagline} onChange={(e) => setDraft({ ...draft, siteTagline: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-900" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block text-xs text-slate-500">Email</label><input value={draft.contactEmail} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900" /></div>
            <div><label className="mb-1 block text-xs text-slate-500">Phone</label><input value={draft.contactPhone} onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900" /></div>
          </div>
        </div>

        <div className="ev-card p-5 space-y-3.5">
          <h3 className="font-display text-sm font-bold text-slate-900">Homepage Hero Card</h3>
          <div><label className="mb-1 block text-xs text-slate-500">Badge</label><input value={draft.heroBadge} onChange={(e) => setDraft({ ...draft, heroBadge: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
          <div><label className="mb-1 block text-xs text-slate-500">Title</label><input value={draft.heroTitle} onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
          <div><label className="mb-1 block text-xs text-slate-500">Subtitle</label><textarea rows={3} value={draft.heroSubtitle} onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-900" /></div>
        </div>
      </div>

      <div className="ev-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2"><Megaphone className="h-4 w-4 text-[#E6842A]" /> Top Announcement Strip</h3>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" checked={draft.announcement.enabled} onChange={(e) => setDraft({ ...draft, announcement: { ...draft.announcement, enabled: e.target.checked } })} className="accent-[#E6842A]" /> Enabled</label>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input value={draft.announcement.message} onChange={(e) => setDraft({ ...draft, announcement: { ...draft.announcement, message: e.target.value } })} className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" />
          <input value={draft.announcement.linkLabel || ''} onChange={(e) => setDraft({ ...draft, announcement: { ...draft.announcement, linkLabel: e.target.value } })} placeholder="Link label" className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" />
        </div>
      </div>

      <div className="ev-card p-5 space-y-3">
        <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#E6842A]" /> Featured Courses</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => {
            const selected = draft.featuredCourseIds.includes(c.id);
            return (
              <label key={c.id} className={`flex items-center gap-2.5 rounded-lg border p-2.5 cursor-pointer text-xs font-medium ${selected ? 'border-[#E6842A] bg-[#FFF7ED] text-slate-900' : 'border-slate-200 bg-white text-slate-600'}`}>
                <input type="checkbox" checked={selected} onChange={() => toggleFeatured(c.id)} className="accent-[#E6842A]" />
                <span className="truncate">{c.title}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="ev-card p-5 space-y-4">
        <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2"><Tag className="h-4 w-4 text-emerald-600" /> Promo Codes & Coupons</h3>
        <form onSubmit={createCoupon} className="grid grid-cols-2 gap-2.5 sm:grid-cols-6 items-end">
          <div className="col-span-2"><input value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} placeholder="SUMMER25" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono uppercase text-slate-900" /></div>
          <select value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as any })} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-800"><option value="percent">% Off</option><option value="fixed">Fixed ETB</option></select>
          <input type="number" min={1} value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900" />
          <input type="number" min={1} value={newCoupon.maxUses} onChange={(e) => setNewCoupon({ ...newCoupon, maxUses: Number(e.target.value) })} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900" />
          <button type="submit" className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white"><Plus className="h-3.5 w-3.5" /> Add</button>
        </form>
        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {coupons.map((cpn) => (
            <div key={cpn.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
              <div className="flex items-center gap-3"><span className="font-mono font-bold text-[#2563EB]">{cpn.code}</span><span className="text-slate-600">{cpn.type === 'percent' ? `${cpn.value}% OFF` : `${cpn.value} ETB OFF`}</span><span className="text-slate-400">{cpn.usedCount}/{cpn.maxUses}</span></div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleCoupon(cpn)} className={`rounded px-2 py-0.5 text-[11px] font-bold ${cpn.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{cpn.active ? 'Active' : 'Paused'}</button>
                <button onClick={() => deleteCoupon(cpn)} className="text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
