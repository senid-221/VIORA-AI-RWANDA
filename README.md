# VIORA AI Rwanda

A responsive health-information and wellness dashboard prototype for Rwanda. The app includes a React/Vite client, an Express API, Firebase Authentication, and an optional Gemini-powered assistant.

## Authentication

The Get Started flow offers:
- Google sign-in using Firebase Authentication.
- Phone sign-in using a Firebase SMS one-time passcode (6 digits).

The phone passcode is an SMS verification code, not a reusable PIN/password. Firebase handles the verification; Viora does not store the code.

### Firebase setup

1. Create a Firebase project and register a Web App.
2. In Firebase Console > Authentication > Sign-in method, enable **Google** and **Phone**.
3. Add the production hostname (and localhost for development) under Authentication > Settings > Authorized domains.
4. Copy the Web App configuration into the deployment environment using the `VITE_FIREBASE_*` variables listed in `.env.example`.
5. Create a Firebase Admin service account and store its complete JSON securely as the server-only `FIREBASE_SERVICE_ACCOUNT_JSON` secret. Never use a service-account key in a `VITE_*` variable or commit it to Git.
6. Configure the same Firebase project for both the web app and Admin SDK. SMS delivery is subject to Firebase phone-auth quotas, billing, and regional availability.

If Firebase web settings are absent, the sign-in screen will explain that configuration is required. If Admin credentials are absent, the API rejects patient-data requests rather than accepting unauthenticated access.

## Run locally

Requirements: Node.js 22 or newer.

```bash
npm install
cp .env.example .env
# Fill in Firebase web config, Firebase Admin service account JSON,
# and optionally GEMINI_API_KEY.
npm run dev
```

Open the local URL printed by Vite/Express (default port: 3000).

## Environment variables

- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MESSAGING_SENDER_ID`: Firebase Web App configuration. These are public client configuration values, not service-account secrets.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: private Firebase Admin service-account JSON used by the server to verify ID tokens. Keep this only in local ignored `.env` files or the hosting provider's secret manager.
- `GEMINI_API_KEY`: optional server-side Gemini API key.
- `APP_URL`: optional public app URL.

## Account data isolation

All patient API routes require a valid Firebase ID token. The server verifies the token and assigns a separate local JSON store to each Firebase UID. Local JSON storage is prototype-only and is not an appropriate production clinical database. Keep `.viora-data/` private and out of source control.

## Current prototype features

- Google and phone SMS-passcode authentication.
- Per-account API authorization and separate local prototype stores.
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
- Firebase authentication alone does not make the app compliant for clinical data. Before real patient use, replace local JSON storage with a managed database designed for sensitive health data and complete Rwanda-specific privacy, health-data, consent, security, and data-residency/legal reviews.

## Production-readiness work required

Before launch with real patients, independently complete and review:

1. Managed database with encryption in transit/at rest, strict access controls, backups, audit trails, retention/deletion policies, and tested recovery.
2. Rwanda-specific privacy, health-data, consent, and data-residency/legal review.
3. Verified clinic and clinician onboarding, credential checks, real availability, booking confirmation/cancellation, and support workflows.
4. Compliant telemedicine/video provider and clear consent/recording policies.
5. Clinical content review, emergency escalation pathways, AI evaluation in Kinyarwanda/English/French, and human oversight.
6. Abuse prevention, rate limiting, monitoring, incident response, dependency scanning, and security testing.

Do not advertise real doctor booking or use the app to process identifiable health data until these controls and integrations are in place.
