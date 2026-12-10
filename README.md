# VIORA AI Rwanda

A responsive health-information and wellness dashboard prototype for Rwanda. The app includes a React/Vite client, an Express API, and an optional Gemini-powered streaming assistant.

## Current prototype features

- Wellness dashboard for activity, heart-rate, sleep, and hydration entries.
- Activity log and simple trend views.
- AI chat panel with streaming responses when `GEMINI_API_KEY` is configured.
- Care-discovery and appointment-request flow using **sample provider records only**.
- Local JSON persistence for prototype data.

## Run locally

Requirements: Node.js 22 or newer.

```bash
npm install
cp .env.example .env
# Add your Gemini API key to .env (keep it private)
npm run dev
```

Open the local URL printed by Vite/Express (default port: 3000).

## Environment variables

- `GEMINI_API_KEY`: server-side Gemini API key. Never expose it in client-side code or commit a real key.
- `APP_URL`: optional public app URL for deployment integrations.

Without a Gemini key, the server can still serve the prototype API, but AI chat is unavailable when Gemini mode is enabled. Keep secrets in your deployment provider's secret manager.

## Quality checks

```bash
npm test
npm run lint
npm run build
```

## Important: prototype and clinical-safety limits

This repository is **not a production medical service** and must not be used for diagnosis or emergency care.

- Dashboard values and profile records currently include sample/demo data. They are not verified patient measurements.
- The specialist names, profiles, and appointment slots are sample records. No real Rwanda clinics or clinician schedules are connected; requests are not transmitted to a provider.
- Video consultations, real patient accounts, wearable integrations, payments, and clinic/hospital integrations are not implemented.
- The current JSON file store is suitable only for a prototype. Do not store real patient records in it.
- The AI assistant provides general health information only. It must not diagnose, prescribe, or delay urgent care.

## Production-readiness work required

Before launch with real patients, complete and independently review:

1. Patient and clinician authentication, role-based authorization, session security, and account recovery.
2. A managed database with encryption in transit/at rest, access controls, backups, audit trails, retention/deletion policies, and tested recovery.
3. Rwanda-specific privacy, health-data, consent, and data-residency/legal review.
4. Verified clinic and clinician onboarding, credential checks, real availability, booking confirmation/cancellation, and support workflows.
5. A compliant telemedicine/video provider and clear consent/recording policies.
6. Clinical content review, emergency escalation pathways, AI evaluation in Kinyarwanda/English/French, and human oversight.
7. Abuse prevention, rate limiting, monitoring, incident response, dependency scanning, and security testing.

Do not advertise real doctor booking or use the app to process identifiable health data until these controls and integrations are in place.
