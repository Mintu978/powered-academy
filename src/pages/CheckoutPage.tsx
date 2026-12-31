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

  // Simulated Chapa hosted checkout modal state (used when server runs in test stub mode)
  const [chapaModal, setChapaModal] = useState<{ txRef: string; amount: number; channel: string } | null>(null);
  const [verifying, setVerifying] = useState(false);

  if (!course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Course not found</h1>
        <Link to="/courses" className="mt-4 inline-block text-indigo-400 underline">Back to Catalog</Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
          <Lock className="mx-auto h-10 w-10 text-indigo-400 mb-3" />
          <h1 className="font-display text-xl font-bold text-white">Sign in to complete checkout</h1>
          <p className="mt-2 text-sm text-slate-400">Your purchase request and course enrollment will be linked to your account.</p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link to={`/login?redirect=/checkout/${course.id}`} className="rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
              Log In
            </Link>
            <Link to={`/signup?redirect=/checkout/${course.id}`} className="rounded-xl border border-slate-700 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800">
              Create Free Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isEnrolled(course.id)) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400 mb-3" />
          <h1 className="font-display text-xl font-bold text-white">You already own this course!</h1>
          <Link to={`/learn/${course.id}`} className="mt-5 inline-flex items-center justify-center rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500">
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
        body: JSON.stringify({
          courseId: course.id,
          currency,
          couponCode: appliedCoupon?.code,
          phone,
        }),
      });
      if (res.mode === 'live' && res.checkoutUrl) {
        notify('Redirecting to Chapa secure checkout...');
        window.location.href = res.checkoutUrl;
        return;
      }
      // Show realistic Chapa sandbox checkout modal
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
        notify('Chapa payment verified! Request submitted for admin approval.');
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

      await apiFetch('/api/payments/manual', {
        method: 'POST',
        body: form,
      });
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
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link to={`/courses/${course.slug}`} className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to course details
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Secure Checkout</h1>
          <p className="mt-1 text-sm text-slate-400">Choose Chapa instant checkout or manual Telebirr/bank receipt verification.</p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-700 bg-slate-900 p-1">
          {(['ETB', 'USD'] as const).map((cur) => (
            <button
              key={cur}
              onClick={() => {
                setCurrency(cur);
                setAppliedCoupon(null);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                currency === cur ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Payment Method Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Method Tabs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setMethod('chapa')}
              className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all ${
                method === 'chapa'
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-white'
                  : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
              }`}
            >
              <CreditCard className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-sm font-bold text-white">Chapa Gateway</p>
                <p className="text-[11px] text-slate-400">Telebirr, CBE, Cards</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMethod('manual_telebirr')}
              className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all ${
                method === 'manual_telebirr'
                  ? 'border-indigo-500/60 bg-indigo-500/10 text-white'
                  : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Smartphone className="h-5 w-5 text-indigo-400" />
              <div>
                <p className="text-sm font-bold text-white">Telebirr Manual</p>
                <p className="text-[11px] text-slate-400">Upload receipt</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMethod('manual_bank')}
              className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all ${
                method === 'manual_bank'
                  ? 'border-indigo-500/60 bg-indigo-500/10 text-white'
                  : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Building2 className="h-5 w-5 text-amber-400" />
              <div>
                <p className="text-sm font-bold text-white">Bank Transfer</p>
                <p className="text-[11px] text-slate-400">CBE / Awash receipt</p>
              </div>
            </button>
          </div>

          {method === 'chapa' ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    Pay with Chapa
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      chapaGatewayConfigured ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {chapaGatewayConfigured ? `${payment.chapaMode} live api` : `${payment.chapaMode} stub mode`}
                    </span>
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Supports Telebirr, CBE Birr, Amole, M-Pesa, Visa, and Mastercard with cryptographic verification webhooks.
                  </p>
                </div>
                <ShieldCheck className="h-7 w-7 text-emerald-400 shrink-0" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                  <input value={user.name} disabled className="w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-slate-400" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Email</label>
                  <input value={user.email} disabled className="w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-slate-400" />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Phone Number (Ethiopia / Chapa)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 911 234 567"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleChapaInitiate}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 disabled:opacity-60 transition-colors"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                {busy ? 'Initializing Chapa...' : `Pay ${formatCurrency(finalAmount, currency)} with Chapa`}
              </button>

              <p className="text-[11px] text-slate-500 text-center">
                A unique <code className="text-slate-400">tx_ref</code> Purchase Request is recorded immediately and verified via <code className="text-slate-400">/api/payments/chapa/verify</code>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleManualSubmit} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-5">
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 space-y-2 text-xs">
                <p className="font-bold text-indigo-200">
                  {method === 'manual_telebirr' ? 'Telebirr Transfer Details' : 'Bank Transfer Details'}
                </p>
                {method === 'manual_telebirr' ? (
                  <p className="text-slate-200">
                    Telebirr Number: <strong className="font-mono text-white">{payment.manualInstructions.telebirrNumber}</strong> ({payment.manualInstructions.telebirrName})
                  </p>
                ) : (
                  <div className="space-y-1 text-slate-200">
                    <p>CBE: <strong className="font-mono text-white">{payment.manualInstructions.cbeAccount}</strong> ({payment.manualInstructions.cbeName})</p>
                    <p>Awash Bank: <strong className="font-mono text-white">{payment.manualInstructions.awashAccount}</strong> ({payment.manualInstructions.awashName})</p>
                  </div>
                )}
                <p className="text-slate-300 pt-1">{payment.manualInstructions.instructionsNote}</p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Sender Name</label>
                  <input
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Transaction Reference ID *</label>
                  <input
                    required
                    value={txRefInput}
                    onChange={(e) => setTxRefInput(e.target.value)}
                    placeholder={method === 'manual_telebirr' ? 'e.g. BL9843210045' : 'e.g. FT2634599812'}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm font-mono text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Upload Receipt Screenshot or PDF (Optional)</label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/50 p-5 text-center hover:border-indigo-500/50 transition-colors">
                  <Upload className="h-6 w-6 text-indigo-400 mb-2" />
                  <span className="text-xs font-medium text-slate-200">
                    {receiptFile ? receiptFile.name : 'Click to attach PNG, JPG, WEBP, or PDF (max 5 MB)'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    className="hidden"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Additional Proof Note</label>
                <textarea
                  rows={2}
                  value={proofNote}
                  onChange={(e) => setProofNote(e.target.value)}
                  placeholder="Optional SMS confirmation text or note for admin..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-60 transition-colors"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Purchase Request ({formatCurrency(finalAmount, currency)})
              </button>
            </form>
          )}
        </div>

        {/* Order Summary Column */}
        <div className="lg:col-span-1">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-5 sticky top-24">
            <h2 className="font-display text-lg font-bold text-white">Order Summary</h2>
            <div className="flex gap-3">
              <img src={course.thumbnailUrl} alt={course.title} className="h-16 w-24 rounded-lg object-cover border border-slate-800 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white line-clamp-2">{course.title}</p>
                <p className="mt-0.5 text-xs text-slate-400">{course.level} • {course.category}</p>
              </div>
            </div>

            {/* Promo Code */}
            <div className="border-t border-slate-800 pt-4">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Tag className="h-3.5 w-3.5 text-indigo-400" />
                Promo Code
              </label>
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="WELCOME20"
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs font-mono text-white uppercase focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="mt-1.5 text-[11px] text-rose-400">{couponError}</p>}
              {appliedCoupon && (
                <p className="mt-1.5 text-[11px] text-emerald-400">
                  Code <strong>{appliedCoupon.code}</strong> applied!
                </p>
              )}
              <p className="mt-2 text-[10px] text-slate-500">Try demo codes: WELCOME20, ETHIO500, LAUNCH30</p>
            </div>

            <div className="space-y-2 border-t border-slate-800 pt-4 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Original price</span>
                <span>{formatCurrency(basePricing.base, currency)}</span>
              </div>
              {totalSaved > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discounts</span>
                  <span>-{formatCurrency(totalSaved, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-800 pt-3 font-display text-lg font-bold text-white">
                <span>Total</span>
                <span>{formatCurrency(finalAmount, currency)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Simulated Chapa Checkout Modal (Test Mode) */}
      {chapaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-emerald-500/40 bg-[#0d1412] shadow-2xl">
            <div className="bg-emerald-600 px-6 py-4 text-white flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">Chapa Checkout (Test Sandbox)</p>
                <p className="font-display text-xl font-bold">{formatCurrency(chapaModal.amount, currency)}</p>
              </div>
              <ExternalLink className="h-5 w-5 opacity-80" />
            </div>
            <div className="p-6 space-y-5">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs">
                <span className="text-slate-400">Transaction Ref: </span>
                <span className="font-mono font-semibold text-emerald-300">{chapaModal.txRef}</span>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-300">Select simulated payment channel:</p>
                <div className="grid grid-cols-3 gap-2">
                  {['Telebirr', 'CBE Birr', 'Card'].map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChapaModal({ ...chapaModal, channel: ch })}
                      className={`rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                        chapaModal.channel === ch
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-800 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleChapaVerify}
                disabled={verifying}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {verifying ? 'Verifying with callback...' : `Complete & Verify Test Payment`}
              </button>

              <button
                type="button"
                onClick={() => {
                  setChapaModal(null);
                  navigate('/dashboard');
                }}
                className="w-full rounded-xl py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Keep as Pending & View Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
