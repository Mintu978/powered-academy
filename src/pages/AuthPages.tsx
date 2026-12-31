import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, UserPlus, ShieldCheck, GraduationCap, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function LoginPage() {
  const { login, cms, notify } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(email, password);
      notify(`Welcome back, ${user.name}!`);
      if (redirect) navigate(redirect);
      else navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  const quickFill = (role: 'admin' | 'student') => {
    if (role === 'admin') {
      setEmail('admin@aipowered.academy');
      setPassword('admin123');
    } else {
      setEmail('abel@student.dev');
      setPassword('student123');
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="ev-card w-full max-w-md p-8">
        <div className="text-center mb-7">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF3E6] border border-[#F6D3AD] font-display text-sm font-extrabold text-[#E6842A]">
            {cms.logoText || 'AP'}
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to continue learning on {cms.siteName}</p>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E6842A] py-2.5 text-sm font-bold text-white hover:bg-[#D4731A] disabled:opacity-60 transition-colors"
          >
            <LogIn className="h-4 w-4" />
            {busy ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Quick Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => quickFill('student')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Demo Student
            </button>
            <button
              type="button"
              onClick={() => quickFill('admin')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#F3D5B5] bg-[#FFF7ED] py-2 text-xs font-semibold text-[#D4731A] hover:bg-[#FCE4C8]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Demo Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Don't have an account?{' '}
          <Link to={`/signup${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="font-bold text-[#D4731A] hover:underline">
            Sign up free
          </Link>
        </p>
      </div>
    </div>
  );
}

export function SignupPage() {
  const { register, cms, notify } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(name, email, password, phone);
      notify('Account created! Welcome to ' + cms.siteName);
      navigate(redirect || '/dashboard');
    } catch (err: any) {
      setError(err.message || 'Sign up failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="ev-card w-full max-w-md p-8">
        <div className="text-center mb-7">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF3E6] border border-[#F6D3AD] font-display text-sm font-extrabold text-[#E6842A]">
            {cms.logoText || 'AP'}
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Create your account</h1>
          <p className="mt-1 text-sm text-slate-500">Start learning with AI-powered study tools</p>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Abebe Kebede" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email address</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Phone Number (optional, for Chapa)</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+251 911 000 000" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none" />
          </div>
          <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E6842A] py-2.5 text-sm font-bold text-white hover:bg-[#D4731A] disabled:opacity-60">
            <UserPlus className="h-4 w-4" />
            {busy ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#D4731A] hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
