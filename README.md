# ViralFlow AI — Complete AI Social Media Automation Platform

ViralFlow AI is a full-stack SaaS web application for content creators and social media managers to bulk-upload videos, analyze them with **Google Gemini**, generate platform-specific titles, captions, and hashtags, schedule posts on an interactive calendar, and publish to **Instagram** and **Facebook** via the official **Meta Graph API**.

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons
- **Backend (Vercel Serverless)**: `/api/*` endpoints (`@vercel/node`)
  - `/api/health` — System & API configuration status
  - `/api/ai/analyze` — Google Gemini video frame & metadata analysis (`@google/genai`)
  - `/api/ai/generate` — Platform-specific title, Instagram caption, Facebook description, and hashtag generator
  - `/api/meta/auth-url` & `/api/meta/callback` — Official Meta OAuth 2.0 flow with AES-256-GCM token encryption
  - `/api/meta/publish` — Official Instagram Reels & Facebook Page video publishing with idempotency
  - `/api/meta/insights` — Official Meta Insights retrieval
  - `/api/cron/publish` — Vercel Cron job (`*/5 * * * *`) for background scheduled publishing
- **Database, Auth & Storage**: Firebase Authentication, Cloud Firestore (`firestore.rules`), and Firebase Cloud Storage (`storage.rules`)

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Configure the Environment Variables from `.env.example`:
   - `GEMINI_API_KEY` (required for AI video analysis & caption generation)
   - `META_APP_ID`, `META_APP_SECRET`, `META_REDIRECT_URI` (required for Instagram/Facebook OAuth & publishing)
   - `VITE_FIREBASE_*` (required for Firebase Auth, Firestore & Cloud Storage)
   - `CRON_SECRET` & `TOKEN_ENCRYPTION_KEY` (for production security)
4. Deploy! Vercel automatically builds the Vite frontend and deploys `/api/*` as serverless functions + the `/api/cron/publish` cron job.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```
