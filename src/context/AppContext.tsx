import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  ActivityLog,
  CMSSettings,
  Coupon,
  Course,
  CourseReview,
  Currency,
  Enrollment,
  PaymentSettings,
  PurchaseRequest,
  User,
} from '../types';
import { createInitialDatabase } from '../../shared/seedData.js';

const TOKEN_KEY = 'apa_auth_token';
const CURRENCY_KEY = 'apa_currency';
const LOCAL_DB_KEY = 'apa_local_db_v1';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  loading: boolean;
  apiOnline: boolean;
  chapaGatewayConfigured: boolean;
  geminiConfigured: boolean;
  user: User | null;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  courses: Course[];
  reviews: CourseReview[];
  enrollments: Enrollment[];
  purchaseRequests: PurchaseRequest[];
  users: User[];
  coupons: Coupon[];
  cms: CMSSettings;
  payment: PaymentSettings;
  activityLogs: ActivityLog[];
  toasts: ToastMessage[];
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<User>;
  logout: () => void;
  apiFetch: <T = any>(path: string, options?: RequestInit) => Promise<T>;
  isEnrolled: (courseId: string) => boolean;
  getEnrollment: (courseId: string) => Enrollment | undefined;
  getPendingRequest: (courseId: string) => PurchaseRequest | undefined;
  enrollFree: (courseId: string) => Promise<void>;
  toggleLessonComplete: (courseId: string, lessonId: string, completed: boolean) => Promise<Enrollment>;
  addReview: (courseId: string, rating: number, comment: string) => Promise<void>;
}

const seed = createInitialDatabase();

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [apiOnline, setApiOnline] = useState(true);
  const [chapaGatewayConfigured, setChapaGatewayConfigured] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [currency, setCurrencyState] = useState<Currency>(
    () => (localStorage.getItem(CURRENCY_KEY) as Currency) || 'ETB'
  );

  const [courses, setCourses] = useState<Course[]>(seed.courses as Course[]);
  const [reviews, setReviews] = useState<CourseReview[]>(seed.reviews as CourseReview[]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [cms, setCms] = useState<CMSSettings>(seed.cms as CMSSettings);
  const [payment, setPayment] = useState<PaymentSettings>(seed.payment as PaymentSettings);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    localStorage.setItem(CURRENCY_KEY, c);
  }, []);

  const apiFetch = useCallback(async <T = any>(path: string, options: RequestInit = {}): Promise<T> => {
    const token = localStorage.getItem(TOKEN_KEY);
    const headers: Record<string, string> = { ...(options.headers as Record<string, string>) };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as T;
  }, []);

  const loadLocalFallback = useCallback(() => {
    setApiOnline(false);
    const saved = localStorage.getItem(LOCAL_DB_KEY);
    const localDb = saved ? JSON.parse(saved) : createInitialDatabase();
    if (!saved) localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(localDb));
    setCourses(localDb.courses);
    setReviews(localDb.reviews);
    setCms(localDb.cms);
    setPayment(localDb.payment);
    setCoupons(localDb.coupons);
    setUsers(localDb.users);
    setEnrollments(localDb.enrollments);
    setPurchaseRequests(localDb.purchaseRequests);
    setActivityLogs(localDb.activityLogs);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await apiFetch('/api/bootstrap');
      setApiOnline(true);
      setCourses(data.courses || []);
      setReviews(data.reviews || []);
      setCms(data.cms || seed.cms);
      setPayment(data.payment || seed.payment);
      setChapaGatewayConfigured(Boolean(data.payment?.chapaGatewayConfigured));
      setGeminiConfigured(Boolean(data.payment?.geminiConfigured));
      setUser(data.user || null);
      setEnrollments(data.enrollments || []);
      setPurchaseRequests(data.purchaseRequests || []);
      setUsers(data.users || []);
      setCoupons(data.coupons || []);
      setActivityLogs(data.activityLogs || []);
      if (data.user === null && localStorage.getItem(TOKEN_KEY)) {
        localStorage.removeItem(TOKEN_KEY);
      }
    } catch {
      loadLocalFallback();
    } finally {
      setLoading(false);
    }
  }, [apiFetch, loadLocalFallback]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (cms?.siteName) {
      document.title = `${cms.siteName} — AI-Powered E-Learning Platform`;
    }
  }, [cms?.siteName]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
      await refresh();
      return data.user;
    },
    [apiFetch, refresh]
  );

  const register = useCallback(
    async (name: string, email: string, password: string, phone?: string) => {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, phone }),
      });
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
      await refresh();
      return data.user;
    },
    [apiFetch, refresh]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setEnrollments([]);
    setPurchaseRequests([]);
    setUsers([]);
    setCoupons([]);
    setActivityLogs([]);
    refresh();
    notify('Signed out successfully.', 'info');
  }, [notify, refresh]);

  const isEnrolled = useCallback(
    (courseId: string) => {
      if (!user) return false;
      if (user.role === 'admin') return true;
      return enrollments.some((e) => e.userId === user.id && e.courseId === courseId);
    },
    [enrollments, user]
  );

  const getEnrollment = useCallback(
    (courseId: string) => {
      if (!user) return undefined;
      return enrollments.find((e) => e.userId === user.id && e.courseId === courseId);
    },
    [enrollments, user]
  );

  const getPendingRequest = useCallback(
    (courseId: string) => {
      if (!user) return undefined;
      return purchaseRequests.find(
        (pr) => pr.userId === user.id && pr.courseId === courseId && pr.status === 'Pending'
      );
    },
    [purchaseRequests, user]
  );

  const enrollFree = useCallback(
    async (courseId: string) => {
      await apiFetch('/api/enrollments/free', {
        method: 'POST',
        body: JSON.stringify({ courseId }),
      });
      await refresh();
      notify('Enrolled! Start learning right away.');
    },
    [apiFetch, notify, refresh]
  );

  const toggleLessonComplete = useCallback(
    async (courseId: string, lessonId: string, completed: boolean) => {
      const res = await apiFetch<{ enrollment: Enrollment }>('/api/enrollments/progress', {
        method: 'POST',
        body: JSON.stringify({ courseId, lessonId, completed }),
      });
      setEnrollments((prev) => {
        const idx = prev.findIndex((e) => e.id === res.enrollment.id);
        if (idx === -1) return [...prev, res.enrollment];
        const next = [...prev];
        next[idx] = res.enrollment;
        return next;
      });
      return res.enrollment;
    },
    [apiFetch]
  );

  const addReview = useCallback(
    async (courseId: string, rating: number, comment: string) => {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ courseId, rating, comment }),
      });
      await refresh();
      notify('Thank you for your review!');
    },
    [apiFetch, notify, refresh]
  );

  return (
    <AppContext.Provider
      value={{
        loading,
        apiOnline,
        chapaGatewayConfigured,
        geminiConfigured,
        user,
        currency,
        setCurrency,
        courses,
        reviews,
        enrollments,
        purchaseRequests,
        users,
        coupons,
        cms,
        payment,
        activityLogs,
        toasts,
        notify,
        dismissToast,
        refresh,
        login,
        register,
        logout,
        apiFetch,
        isEnrolled,
        getEnrollment,
        getPendingRequest,
        enrollFree,
        toggleLessonComplete,
        addReview,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
