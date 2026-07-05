# Kisan AI — Product Requirements

## Vision
A Telugu-first, voice-powered farming companion for small/marginal/tenant/elderly farmers in Andhra Pradesh and Telangana. Voice-first, offline-first, low-literacy friendly.

## Phase 0 MVP Scope (this build)
1. **Onboarding** — Language select (Telugu / Hindi / English), 4-digit PIN, profile capture, auto-login on next launch.
2. **Home dashboard** — Important alerts, Weather + Prices mini-cards, Crop Analysis card (symptom chips + describe + Analyze CTA), My Lands snapshot, quick tiles (Schemes / Community / Learn).
3. **Prices tab** — Search, category chips (Local / APMC / Export), Smart Analysis prediction card, live market rate list with % change, Pro Tip + Alerts cards.
4. **Talk AI tab** — Chat interface (Telugu/Hindi/English) with Gemini 2.5 Flash. Sample Telugu prompt. Dual Verification Engine (yellow follow-up card with Yes/No pill answers → final verified diagnosis). Upload / Take photo → vision analysis. TTS via `expo-speech`.
5. **Weather tab** — Open-Meteo live data. Red heavy-rain alert banner, big weather hero (temp, condition, rain probability), Humidity + Wind cards, Agricultural Action card, 24-hour horizontal pills, Soil Moisture row.
6. **Schemes tab** — Curated list of Indian government farm schemes (PM-KISAN, PMFBY, KCC, YSR Rythu Bharosa, Rythu Bandhu, Soil Health) with Telugu titles/eligibility and external "Learn more" links.
7. **My Lands** (accessible from Home avatar) — Cloud Synced/Offline Ready status pills, stats (Total Area / Active Crops), estate cards with image + ownership tag + acres/crop/location + Details/Manage CTA, dashed "Add New Land" card with modal form.

## Backend (FastAPI + MongoDB)
- `/api/auth/register`, `/api/auth/login`, `/api/auth/otp/send`, `/api/auth/otp/verify`, `/api/auth/google`, `DELETE /api/auth/{id}`
- `/api/lands/{user_id}`, `POST /api/lands`, `DELETE /api/lands/{id}`
- `/api/weather` (Open-Meteo proxy)
- `/api/prices?market=local|apmc|export` (seeded)
- `/api/chat` (Gemini 2.5 Flash streaming reply + follow-ups)
- `/api/diagnose` + `/api/diagnose/verify` (dual verification engine)
- `/api/schemes`
- `/api/diagnoses/{user_id}`

## Integrations
- **Gemini 2.5 Flash** via Emergent Universal LLM key (`EMERGENT_LLM_KEY`), text + vision, Telugu output.
- **Open-Meteo** — free, no API key.
- **expo-speech** — client-side TTS.
- **expo-image-picker** — camera + gallery for disease detection.

## Design
See `/app/design_guidelines.json`. Forest green (#14532D) + amber (#FBBF24) accent, off-white/mint background, generous spacing, 48pt+ tap targets, elderly-friendly typography.

## Not in this MVP (defer)
Community, Learn Farming detail screens, Farm Diary, WhatsApp bot, offline TFLite, on-device Whisper, Firebase phone OTP (mocked instead), Emergent Google OAuth flow wiring.

## Known Simplifications (MOCKED)
- **OTP:** Mocked (demo OTP `123456`); no real Twilio/WhatsApp integration.
- **Google login:** Endpoint accepts email+name directly; real Google OAuth screen not wired.
- **STT:** `expo-speech` handles TTS only. STT input is via keyboard for MVP; a "Type or speak" input is provided. Native STT via Whisper.cpp deferred to future dev-build phase.
