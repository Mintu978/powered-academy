-- =========================================================================
-- AI Powered Academy — Supabase / PostgreSQL Schema
-- Run this SQL in Supabase SQL Editor when switching from local JSON store
-- =========================================================================

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  avatar_url text,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id text primary key,
  slug text unique not null,
  title text not null,
  subtitle text,
  description text not null,
  category text not null,
  level text not null check (level in ('Beginner', 'Intermediate', 'Advanced')),
  thumbnail_url text,
  price_etb numeric(12,2) not null default 0,
  price_usd numeric(10,2) not null default 0,
  discount_percent integer not null default 0,
  instructor jsonb not null default '{}'::jsonb,
  outcomes jsonb not null default '[]'::jsonb,
  prerequisites jsonb not null default '[]'::jsonb,
  sections jsonb not null default '[]'::jsonb,
  rating numeric(3,2) not null default 4.8,
  reviews_count integer not null default 0,
  enrolled_count integer not null default 0,
  is_published boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id text not null references public.courses(id) on delete cascade,
  completed_lesson_ids jsonb not null default '[]'::jsonb,
  certificate_id text,
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, course_id)
);

create table if not exists public.purchase_requests (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  user_email text not null,
  course_id text not null references public.courses(id) on delete cascade,
  course_title text not null,
  original_amount numeric(12,2) not null,
  discount_amount numeric(12,2) not null default 0,
  final_amount numeric(12,2) not null,
  currency text not null default 'ETB' check (currency in ('ETB', 'USD')),
  coupon_code text,
  payment_method text not null check (payment_method in ('chapa', 'manual_telebirr', 'manual_bank')),
  tx_ref text not null unique,
  chapa_checkout_url text,
  chapa_verified boolean not null default false,
  receipt_url text,
  sender_name text,
  proof_note text,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  course_id text not null references public.courses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id text primary key,
  code text unique not null,
  type text not null check (type in ('percent', 'fixed')),
  value numeric(10,2) not null,
  max_uses integer not null default 100,
  used_count integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true
);

create table if not exists public.site_settings (
  id text primary key default 'default',
  cms jsonb not null default '{}'::jsonb,
  payment jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  message text not null,
  actor text,
  created_at timestamptz not null default now()
);
