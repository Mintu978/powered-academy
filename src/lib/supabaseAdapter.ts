/**
 * Supabase / Firebase Swap-In Adapter Interface
 * ---------------------------------------------
 * The platform currently connects to the Express + JSON persistence backend
 * (`/api/*`) with automatic localStorage fallback for static deployments.
 *
 * To switch to Supabase in production:
 * 1. Run `supabase/schema.sql` in your Supabase project SQL Editor.
 * 2. Set `VITE_DATA_PROVIDER=supabase`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`.
 * 3. Install `@supabase/supabase-js` and wire the client methods below.
 */

export const DATA_PROVIDER = (import.meta.env.VITE_DATA_PROVIDER || 'api') as 'api' | 'local' | 'supabase';

export const supabaseConfig = {
  url: import.meta.env.VITE_SUPABASE_URL || '',
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  isConfigured: Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY),
};

export const TABLE_NAMES = {
  profiles: 'profiles',
  courses: 'courses',
  enrollments: 'enrollments',
  purchaseRequests: 'purchase_requests',
  reviews: 'reviews',
  coupons: 'coupons',
  siteSettings: 'site_settings',
  activityLogs: 'activity_logs',
} as const;
