# VIORA AI Rwanda

A responsive health-information and wellness dashboard prototype for Rwanda. The app includes a React/Vite client, an Express API, Google Cloud OAuth 2.0 authentication, Neon PostgreSQL account storage, and an optional Gemini-powered assistant.

## Authentication: Google Cloud OAuth 2.0

The Get Started flow opens a polished Log in / Sign up card. Both actions use Google sign-in; first-time Google accounts are automatically created in Neon and returning users are signed in.

1. Create a Google Cloud project and configure the OAuth consent screen.
2. Create an OAuth Client ID with application type **Web application**.
3. Add your local and production domains to **Authorized JavaScript origins**.
4. Add the exact callback URL to **Authorized redirect URIs**: `https://YOUR_DOMAIN/api/auth/google/callback`.
5. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, and `SESSION_SECRET` in the server environment.
6. In Neon, create a project and set `DATABASE_URL` to its pooled PostgreSQL connection string.
7. On first server startup, Viora creates the `viora_users` account table automatically.

The OAuth client secret and session secret are server-only secrets. Never place them in `VITE_*` variables, browser code, or Git.

## Run locally

Requirements: Node.js 22 or newer.

```bash
npm install
cp .env.example .env
# Fill in Google OAuth, Neon DATABASE_URL and SESSION_SECRET.
npm run dev
```

Open the local URL printed by the server (default port: 3000).

## Environment variables

- `GOOGLE_CLIENT_ID`: Google Cloud OAuth web client ID.
- `GOOGLE_CLIENT_SECRET`: private Google OAuth client secret.
- `GOOGLE_CALLBACK_URL`: exact server callback URL registered in Google Cloud.
- `DATABASE_URL`: Neon PostgreSQL connection string.
- `SESSION_SECRET`: long random secret used to sign HTTP-only session cookies.
- `GEMINI_API_KEY`: optional server-side Gemini API key.
- `APP_URL`: public application origin.

## Data storage status

Google account identity and profile fields (Google subject ID, verified email, display name, avatar URL, and timestamps) are stored in Neon PostgreSQL. The current wellness dashboard records, activity history, chat history, and sample care bookings still use a per-account local JSON prototype store under `.viora-data/`. They have **not yet been migrated to Neon** and must not be treated as production patient records.

## Current prototype features

- Google Cloud OAuth 2.0 sign-in and first-time account creation.
- Signed, HTTP-only session cookies.
- Neon-backed account identity table.
- Wellness dashboard for activity, heart-rate, sleep, and hydration entries.
- Activity log and simple trend views.
- Optional Gemini-powered chat.
- Care-discovery and appointment-request flow using **sample provider records only**.

## Quality checks

```bash
npm test
npm run lint
npm run build
```

## Important clinical and production limits

This repository is **not a production medical service** and must not be used for diagnosis or emergency care.

- Dashboard values and initial activity records include sample/demo data. They are not verified patient measurements.
- The specialist names, profiles, and appointment slots are sample records. No real Rwanda clinics or clinician schedules are connected; requests are not transmitted to a provider.
- Video consultations, real patient records, wearable integrations, payments, and clinic/hospital integrations are not implemented.
- The AI assistant provides general health information only. It must not diagnose, prescribe, or delay urgent care.
- Before real patient use, migrate all patient and wellness data from local JSON to appropriately secured managed PostgreSQL tables; implement ownership policies, backups, audit trails, retention/deletion, encryption, monitoring, and tested recovery; and complete Rwanda-specific privacy, health-data, consent, security, and data-residency/legal reviews.

Do not advertise real doctor booking or use the app to process identifiable health data until these controls and integrations are in place.
