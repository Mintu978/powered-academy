import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ShieldCheck,
  CreditCard,
  Smartphone,
  Building2,
  Upload,
  Tag,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, getCoursePrice } from '../lib/format';

export function CheckoutPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const {
    courses,
    currency,
    setCurrency,
    user,
    payment,
    chapaGatewayConfigured,
    isEnrolled,
    apiFetch,
    refresh,
    notify,
  } = useApp();

  const course = useMemo(() => courses.find((c) => c.id === courseId || c.slug === courseId), [courses, courseId]);

  const [method, setMethod] = useState<'chapa' | 'manual_telebirr' | 'manual_bank'>('chapa');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; final: number; discount: number } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [senderName, setSenderName] = useState(user?.name || '');
  const [txRefInput, setTxRefInput] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const [chapaModal, setChapaModal] = useState<{ txRef: string; amount: number; channel: string } | null>(null);
  const [verifying, setVerifying] = useState(false);

  if (!course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Course not found</h1>
        <Link to="/courses" className="mt-4 inline-block font-semibold text-[#D4731A] underline">Back to Catalog</Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="ev-card p-8">
          <Lock className="mx-auto h-10 w-10 text-[#E6842A] mb-3" />
          <h1 className="font-display text-xl font-bold text-slate-900">Sign in to complete checkout</h1>
          <p className="mt-2 text-sm text-slate-500">Your purchase request and enrollment will be linked to your account.</p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link to={`/login?redirect=/checkout/${course.id}`} className="rounded-lg bg-[#E6842A] py-2.5 text-sm font-bold text-white hover:bg-[#D4731A]">
              Log In
            </Link>
            <Link to={`/signup?redirect=/checkout/${course.id}`} className="rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Create Free Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isEnrolled(course.id)) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="ev-card border-emerald-200 bg-emerald-50/40 p-8">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 mb-3" />
          <h1 className="font-display text-xl font-bold text-slate-900">You already own this course!</h1>
          <Link to={`/learn/${course.id}`} className="mt-5 inline-flex rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">
            Go to Course Player
          </Link>
        </div>
      </div>
    );
  }

  const basePricing = getCoursePrice(course, currency);
  const finalAmount = appliedCoupon ? appliedCoupon.final : basePricing.final;
  const totalSaved = Math.max(0, basePricing.base - finalAmount);

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await apiFetch('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim(), courseId: course.id, currency }),
      });
      setAppliedCoupon({
        code: res.coupon.code,
        final: res.pricing.finalAmount,
        discount: res.pricing.discountAmount,
      });
      notify(`Promo code ${res.coupon.code} applied!`);
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponError(err.message || 'Invalid coupon code');
    }
  };

  const handleChapaInitiate = async () => {
    setBusy(true);
    try {
      const res = await apiFetch('/api/payments/chapa/initiate', {
        method: 'POST',
        body: JSON.stringify({ courseId: course.id, currency, couponCode: appliedCoupon?.code, phone }),
      });
      if (res.mode === 'live' && res.checkoutUrl) {
        notify('Redirecting to Chapa secure checkout...');
        window.location.href = res.checkoutUrl;
        return;
      }
      setChapaModal({ txRef: res.txRef, amount: finalAmount, channel: 'Telebirr' });
    } catch (err: any) {
      notify(err.message || 'Failed to start Chapa checkout', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleChapaVerify = async () => {
    if (!chapaModal) return;
    setVerifying(true);
    try {
      const res = await apiFetch(`/api/payments/chapa/verify/${encodeURIComponent(chapaModal.txRef)}`, {
        method: 'POST',
        body: JSON.stringify({ channel: chapaModal.channel }),
      });
      await refresh();
      setChapaModal(null);
      if (res.purchaseRequest?.status === 'Approved') {
        notify('Chapa payment verified & approved! Course unlocked.');
        navigate(`/learn/${course.id}`);
      } else {
        notify('Chapa payment verified! Submitted for admin approval.');
        navigate('/dashboard');
      }
    } catch (err: any) {
      notify(err.message || 'Verification failed', 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txRefInput.trim()) {
      notify('Please enter your transaction reference ID.', 'error');
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append('courseId', course.id);
      form.append('currency', currency);
      if (appliedCoupon?.code) form.append('couponCode', appliedCoupon.code);
      form.append('paymentMethod', method);
      form.append('txRef', txRefInput.trim());
      form.append('senderName', senderName.trim());
      form.append('proofNote', proofNote.trim());
      if (receiptFile) form.append('receipt', receiptFile);

      await apiFetch('/api/payments/manual', { method: 'POST', body: form });
      await refresh();
      notify('Purchase request submitted! Admin will review your receipt shortly.');
      navigate('/dashboard');
    } catch (err: any) {
      notify(err.message || 'Failed to submit receipt', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link to={`/courses/${course.slug}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to course curriculum
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Secure Checkout</h1>
          <p className="mt-1 text-sm text-slate-500">Pay via Chapa gateway or manual Telebirr / Bank transfer receipt upload.</p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          {(['ETB', 'USD'] as const).map((cur) => (
            <button
              key={cur}
              onClick={() => {
                setCurrency(cur);
                setAppliedCoupon(null);
              }}
              className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${
                currency === cur ? 'bg-[#E6842A] text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setMethod('chapa')}
              className={`ev-card flex flex-col items-start gap-2 p-4 text-left transition-all ${
                method === 'chapa' ? 'border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500/30' : 'hover:border-slate-300'
              }`}
            >
              <CreditCard className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-xs font-bold text-slate-900">Chapa Gateway</p>
                <p className="text-[11px] text-slate-500">Telebirr, CBE, Cards</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMethod('manual_telebirr')}
              className={`ev-card flex flex-col items-start gap-2 p-4 text-left transition-all ${
                method === 'manual_telebirr' ? 'border-[#E6842A] bg-[#FFF7ED] ring-1 ring-[#E6842A]/30' : 'hover:border-slate-300'
              }`}
            >
              <Smartphone className="h-5 w-5 text-[#E6842A]" />
              <div>
                <p className="text-xs font-bold text-slate-900">Telebirr Manual</p>
                <p className="text-[11px] text-slate-500">Upload receipt</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMethod('manual_bank')}
              className={`ev-card flex flex-col items-start gap-2 p-4 text-left transition-all ${
                method === 'manual_bank' ? 'border-[#E6842A] bg-[#FFF7ED] ring-1 ring-[#E6842A]/30' : 'hover:border-slate-300'
              }`}
            >
              <Building2 className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-xs font-bold text-slate-900">Bank Transfer</p>
                <p className="text-[11px] text-slate-500">CBE / Awash receipt</p>
              </div>
            </button>
          </div>

          {method === 'chapa' ? (
            <div className="ev-card p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                    Pay with Chapa
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      chapaGatewayConfigured ? 'bg-emerald-100 text-emerald-700' : 'bg-[#FFF3E6] text-[#D4731A]'
                    }`}>
                      {chapaGatewayConfigured ? `${payment.chapaMode} live api` : `${payment.chapaMode} stub mode`}
                    </span>
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Supports Telebirr, CBE Birr, Amole, M-Pesa, Visa, and Mastercard with HMAC verification webhooks.
                  </p>
                </div>
                <ShieldCheck className="h-6 w-6 text-emerald-600 shrink-0" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
                  <input value={user.name} disabled className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                  <input value={user.email} disabled className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500" />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Phone Number (Ethiopia / Chapa)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 911 234 567"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleChapaInitiate}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                {busy ? 'Initializing Chapa...' : `Pay ${formatCurrency(finalAmount, currency)} with Chapa`}
              </button>
            </div>
          ) : (
            <form onSubmit={handleManualSubmit} className="ev-card p-6 space-y-5">
              <div className="rounded-xl border border-[#F3D5B5] bg-[#FFF7ED] p-4 space-y-1.5 text-xs text-slate-700">
                <p className="font-bold text-[#9A4A0B]">
                  {method === 'manual_telebirr' ? 'Telebirr Transfer Details' : 'Bank Transfer Details'}
                </p>
                {method === 'manual_telebirr' ? (
                  <p>Telebirr: <strong className="font-mono text-slate-900">{payment.manualInstructions.telebirrNumber}</strong> ({payment.manualInstructions.telebirrName})</p>
                ) : (
                  <>
                    <p>CBE: <strong className="font-mono text-slate-900">{payment.manualInstructions.cbeAccount}</strong> ({payment.manualInstructions.cbeName})</p>
                    <p>Awash Bank: <strong className="font-mono text-slate-900">{payment.manualInstructions.awashAccount}</strong> ({payment.manualInstructions.awashName})</p>
                  </>
                )}
                <p className="pt-1 text-slate-600">{payment.manualInstructions.instructionsNote}</p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Sender Name</label>
                  <input required value={senderName} onChange={(e) => setSenderName(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Transaction Reference ID *</label>
                  <input required value={txRefInput} onChange={(e) => setTxRefInput(e.target.value)} placeholder="e.g. FT2634599812" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none" />
                </div>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center hover:border-[#E6842A] transition-colors">
                <Upload className="h-6 w-6 text-[#E6842A] mb-1.5" />
                <span className="text-xs font-semibold text-slate-700">
                  {receiptFile ? receiptFile.name : 'Upload receipt screenshot or PDF (max 5 MB)'}
                </span>
                <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="hidden" onChange={(e) => setReceiptFile(e.target.files?.[0] || null)} />
              </label>

              <textarea rows={2} value={proofNote} onChange={(e) => setProofNote(e.target.value)} placeholder="Optional SMS confirmation or note for admin..." className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none" />

              <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E6842A] py-3 text-sm font-bold text-white hover:bg-[#D4731A] disabled:opacity-60">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Purchase Request ({formatCurrency(finalAmount, currency)})
              </button>
            </form>
          )}
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="ev-card p-5 space-y-4 sticky top-24">
            <h2 className="font-display text-base font-bold text-slate-900">Order Summary</h2>
            <div className="flex gap-3">
              <img src={course.thumbnailUrl} alt={course.title} className="h-14 w-22 rounded-lg object-cover border border-slate-200 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 line-clamp-2">{course.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">{course.level} • {course.category}</p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Tag className="h-3.5 w-3.5 text-[#E6842A]" />
                Promo Code
              </label>
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="WELCOME20"
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono uppercase text-slate-900 focus:border-[#E6842A] focus:outline-none"
                />
                <button type="button" onClick={handleApplyCoupon} className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200">
                  Apply
                </button>
              </div>
              {couponError && <p className="mt-1 text-[11px] text-rose-600">{couponError}</p>}
              {appliedCoupon && <p className="mt-1 text-[11px] text-emerald-600 font-semibold">Code {appliedCoupon.code} applied!</p>}
              <p className="mt-1.5 text-[10px] text-slate-400">Demo codes: WELCOME20, ETHIO500, LAUNCH30</p>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Original price</span>
                <span>{formatCurrency(basePricing.base, currency)}</span>
              </div>
              {totalSaved > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Discounts</span>
                  <span>-{formatCurrency(totalSaved, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-2.5 font-display text-lg font-extrabold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(finalAmount, currency)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Simulated Chapa Checkout Modal */}
      {chapaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="bg-emerald-600 px-6 py-4 text-white flex items-center justify-between">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wider opacity-90">Chapa Checkout (Test Sandbox)</p>
                <p className="font-display text-xl font-extrabold">{formatCurrency(chapaModal.amount, currency)}</p>
              </div>
              <ExternalLink className="h-5 w-5 opacity-80" />
            </div>
            <div className="p-6 space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <span className="text-slate-500">Transaction Ref: </span>
                <span className="font-mono font-bold text-emerald-700">{chapaModal.txRef}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['Telebirr', 'CBE Birr', 'Card'].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChapaModal({ ...chapaModal, channel: ch })}
                    className={`rounded-lg border py-2 text-xs font-bold ${
                      chapaModal.channel === ch ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
              <button onClick={handleChapaVerify} disabled={verifying} className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
                {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {verifying ? 'Verifying...' : 'Complete & Verify Test Payment'}
              </button>
              <button onClick={() => { setChapaModal(null); navigate('/dashboard'); }} className="w-full py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
                Keep as Pending & View Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
