# EduNexus

Smart campus platform for students, faculty, and administrators — built with React, TanStack Start, TypeScript, Tailwind CSS, Supabase, and Python FastAPI.

## Development

Install dependencies and start the local development server:

```sh
pnpm install
cp .env.example .env
pnpm dev
```

Initialize your Supabase project schema using [`init_supabase.sql`](init_supabase.sql).

## Deploying on Vercel

This frontend uses TanStack Start + Nitro, which supports Vercel out of the box (`pnpm build`).

1. Import this GitHub repository in Vercel (Framework Preset: **Other** or **Vite**, Build Command: `pnpm build`, Install Command: `pnpm install`).
2. Add the environment variables from `.env.example` in Vercel Project Settings:
   - `VITE_SUPABASE_URL` & `SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` & `SUPABASE_PUBLISHABLE_KEY`
   - `VITE_SUPABASE_PROJECT_ID` & `SUPABASE_PROJECT_ID`
   - `VITE_BACKEND_URL` *(optional — only if hosting `backend/` FastAPI externally)*
3. In **Supabase → Authentication → URL Configuration**, add your production Vercel URL (e.g. `https://your-app.vercel.app/**`) to Redirect URLs for Google OAuth sign-in.

## Tech Stack

- **Frontend**: React, TanStack Start, TanStack Query, TypeScript, Tailwind CSS
- **Database & Auth**: Supabase (PostgreSQL, Row-Level Security, Google OAuth)
- **Backend API**: Python FastAPI (`backend/`)
