# AI Powered Academy — E-Learning Platform

A full-stack, responsive, dark-mode-first E-Learning platform built from the **AI Powerd** curriculum archive with **Chapa payment integration**, manual **Telebirr / Bank receipt upload**, **embedded YouTube lessons**, **downloadable PDFs & class notes**, a **Gemini AI-Powered Study Assistant**, **automatic completion certificates**, and a **full-control Admin Dashboard**.

## Included Curriculum (Seeded from Source Archive)
- **Phase 4 Orientation & Developer Workflow Essentials** (Free • 3 YouTube lessons)
- **Week 1: AI-Powered Application Development & Netflix Clone** (9 YouTube lessons + 2 downloadable PDFs)
- **Week 2: AI Application Architecture & ChatGPT Clone** (12 YouTube lessons + API docs & exercise PDFs)
- **Week 3: Beyond Keywords — Embeddings, Semantic Search & AI Forum** (20 YouTube lessons + PDF + architecture diagrams + GitHub repo)
- **Week 4: Chat With Your Data — Retrieval-Augmented Generation (RAG)** (3 YouTube lessons + Theory of RAG PDF + live demo & GitHub repo)
- **Bonus Track: Abe Garage Full-Stack Business App** (10 YouTube sessions + 10 original class notes `.txt`)

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:4000`

### Demo Accounts
- **Admin:** `admin@aipowered.academy` / `admin123`
- **Student:** `abel@student.dev` / `student123`
- **Student:** `selam@student.dev` / `student123`

### Demo Promo Codes
- `WELCOME20` — 20% off
- `ETHIO500` — 500 ETB off
- `LAUNCH30` — 30% off

## Chapa Payment Integration
- **Initiate:** `POST /api/payments/chapa/initiate`
- **Verify:** `POST /api/payments/chapa/verify/:txRef`
- **Webhook:** `POST /api/payments/chapa/webhook` (HMAC-SHA256 `chapa-signature` check)
- **Manual Fallback:** `POST /api/payments/manual` (Telebirr / Bank receipt image or PDF upload)

Leave `CHAPA_SECRET_KEY` as placeholder to run in safe **Test Stub Mode** (simulated hosted checkout modal), or paste your real Chapa secret key from https://dashboard.chapa.co into `.env` for live API initialization and verification.

## Gemini AI Study Assistant
- Endpoint: `POST /api/ai/study-assistant`
- Automatically uses **Google Gemini** (`GEMINI_MODEL=gemini-2.5-flash`) when `GEMINI_API_KEY` is configured in `.env`.
- Falls back gracefully to a lesson-context-aware local study coach when no API key is present.

## Supabase Swap-In
A ready-to-run PostgreSQL schema is provided at `supabase/schema.sql`, with adapter config in `src/lib/supabaseAdapter.ts`.
