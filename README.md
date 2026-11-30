<div align="center">

# MoneyVerse

### **Learn Money by Managing Life & Business.**

A gamified financial literacy platform where learners practice personal finance, run virtual small businesses, complete Indian Rupee (`₹`) lessons and quizzes, earn XP and badges, compete on a privacy-safe leaderboard, and receive AI-powered financial mentoring via Groq.

[![Live Frontend](https://img.shields.io/badge/Live_App-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://moneyverse-kappa.vercel.app)
[![Live API](https://img.shields.io/badge/Live_API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=000000)](https://moneyverse-api.onrender.com/api/health)
[![React](https://img.shields.io/badge/React_18-Vite_6-61DAFB?style=for-the-badge&logo=react&logoColor=000000)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js_22-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=000000)](https://firebase.google.com/)
[![Groq](https://img.shields.io/badge/AI_Mentor-Groq_SDK-F55036?style=for-the-badge)](https://console.groq.com/)

[Live Application](https://moneyverse-kappa.vercel.app) · [API Health Check](https://moneyverse-api.onrender.com/api/health) · [Fresh Laptop Setup Guide](SETUP.md) · [Repository](https://github.com/Parnika1804/moneyverse)

</div>

---

## Live Deployment

| Service | Platform | URL |
| --- | --- | --- |
| **Frontend (React SPA)** | Vercel | https://moneyverse-kappa.vercel.app |
| **Backend (Express API)** | Render | https://moneyverse-api.onrender.com |
| **API Health Check** | Render | https://moneyverse-api.onrender.com/api/health |
| **Source Code** | GitHub | https://github.com/Parnika1804/moneyverse |

> **Render Free-Tier Note:** The hosted backend sleeps after ~15 minutes of inactivity. The very first request after idle time may take 30–50 seconds while the server wakes up.

---

## What MoneyVerse Does

Most students and young earners learn money through costly trial and error because traditional financial literacy resources are passive. **MoneyVerse** turns personal and business finance into an interactive, server-verified Indian Rupee (`₹`) sandbox where every decision has realistic consequences—without risking real money.

### Key Features

1. **Firebase Authentication & Student Dashboard**
   - Email/Password signup, login, and logout powered by Firebase Authentication.
   - Protected routes on the frontend and Firebase ID token verification (`verifyFirebaseToken`) on every student backend endpoint.
   - New student profiles initialize automatically in Cloud Firestore (`users/{uid}`) with a `₹30,000` virtual wallet, `0 XP`, `Level 1`, `badges: []`, and `recentActivities: []`. Passwords are never stored in Firestore.
2. **Personal Finance Simulation (12 Months)**
   - Manage `₹30,000` starting wallet and `₹30,000` monthly income across 12 months.
   - Choose monthly **savings percentage (`0–100%`)**, **spending budget**, **loans (`2%` monthly interest)**, and **loan repayments**.
   - Face unexpected life events (medical emergencies, inflation spikes, rent increases, bonuses, side-income opportunities) with server-side non-negative balance protection, Recharts visualizations, a 12-month timeline, resume support, and a final health score (`0–100`) and grade (`A+`–`D`).
3. **Business Simulation (12 Weeks)**
   - Launch a **Café**, **Bakery**, or **Clothing Store** with `₹50,000` starting capital.
   - Make weekly decisions on **restock units**, **selling price**, and **marketing spend**.
   - Deterministic seeded backend engine computes demand, inventory, units sold, revenue, expenses, profit/loss, remaining cash, and business score while simulating supplier price hikes, festival demand surges, equipment breakdowns, supplier discounts, and reduced demand.
4. **Learning Hub, Quiz Engine, XP & Leaderboard**
   - Six beginner-friendly Indian Rupee (`₹`) lessons: **Banking**, **Budgeting**, **Loans and Interest**, **Taxation**, **Entrepreneurship**, and **Inflation** (3 four-option MCQs each).
   - Server-side grading strips answer keys before sending lessons, awards `25 XP` per newly mastered question, blocks duplicate XP farming using Firestore transactions, updates levels (`500 XP` per level) and badges, and powers a privacy-safe Top-10 Leaderboard (never exposing emails, UIDs, or wallets).
   - Uses Google Cloud Storage (`GCS_BUCKET_NAME`) when configured, and automatically falls back to the local bundled `server/content/lessons.json` when no bucket is configured (zero billing required).
5. **Groq AI Financial Mentor (Read-Only)**
   - Powered by the official `groq-sdk` on the backend (default model: `openai/gpt-oss-120b`).
   - Six AI-powered advisory features grounded strictly in the student's verified Firestore runs:
     - **Performance Analysis** (savings, spending, debt, strengths & weaknesses)
     - **Mistake Detection** (risky spending, avoidable debt & how to fix)
     - **Personalised Financial Advice** (practical INR action plan)
     - **Explain My Decisions** (month-by-month cause-and-effect explanations)
     - **Financial Challenges** (tailored educational scenarios)
     - **Business Mentor** (inventory, pricing, marketing, expenses & profitability review)
   - Strictly **read-only**: strips PII before calling Groq, enforces per-user rate limits and timeouts, never modifies balances or simulation results, and degrades cleanly to fallback mode if `GROQ_API_KEY` is not set.

---

## Technology Stack & Architecture

| Layer | Technologies |
| --- | --- |
| **Frontend (`/client`)** | React 18, Vite 6, Tailwind CSS 4, React Router 7, Axios, Lucide React, Recharts, Firebase Web SDK |
| **Backend (`/server`)** | Node.js 22 (ESM), Express 4, Helmet, CORS, Morgan, Firebase Admin SDK, `groq-sdk`, `@google-cloud/storage` |
| **Auth & Database** | Firebase Authentication (Email/Password), Cloud Firestore |
| **AI Provider** | Groq API (`openai/gpt-oss-120b`, server-side only) |
| **Content Fallback** | Local `server/content/lessons.json` (optional Google Cloud Storage bucket) |
| **Deployment** | Vercel (Frontend SPA) + Render (Backend API) + optional multi-stage `Dockerfile` |

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    React + Vite Frontend (/client)                      │
│  Landing │ Auth │ Dashboard │ Personal Sim │ Business Sim │ Learning    │
│  AI Mentor UI                                                           │
│    • Firebase Web SDK signs users in & issues short-lived ID tokens     │
│    • Axios automatically sends `Authorization: Bearer <idToken>`        │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ HTTPS / Vite Dev Proxy (/api)
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   Node.js + Express Backend (/server)                   │
│  /api/health      -> Public health check                                │
│  /api/profile     -> Student wallet, XP, level, badges, activities      │
│  /api/personal    -> Deterministic 12-month Personal Finance engine     │
│  /api/business    -> Deterministic 12-week Business Simulation engine   │
│  /api/content     -> Lessons loader (GCS / local fallback) + Quiz/XP    │
│  /api/leaderboard -> Privacy-safe Top-10 XP rankings                    │
│  /api/mentor      -> Read-only Firestore context -> Groq AI adapter     │
└──────────────┬──────────────────────────────────┬───────────────────────┘
               │ Firebase Admin SDK               │ Server-side HTTPS (groq-sdk)
               ▼                                  ▼
┌───────────────────────────────────┐   ┌─────────────────────────────────┐
│     Firebase Auth & Firestore     │   │      Groq API (Read-Only)       │
│  • Verifies ID tokens             │   │  • PII-stripped run metrics     │
│  • users/{uid}                    │   │  • Structured JSON advisories   │
│  • users/{uid}/runs/{runId}       │   │  • Never modifies user balances │
│  • users/{uid}/businessRuns/{id}  │   └─────────────────────────────────┘
└───────────────────────────────────┘
```

---

## Project Folder Structure

```text
moneyverse/
├── client/                              # Frontend React + Vite application
│   ├── src/
│   │   ├── components/
│   │   │   ├── business/                # Business charts, event popup, 12-week timeline, final report
│   │   │   ├── learning/                # Top-10 LeaderboardCard
│   │   │   ├── mentor/                  # AdvisoryCard renderer for Groq JSON responses
│   │   │   ├── personal/                # Personal finance charts, event popup, 12-month timeline, results
│   │   │   ├── DashboardLayout.jsx      # Responsive sidebar, mobile drawer, and top bar
│   │   │   └── ProtectedRoute.jsx       # Redirects unauthenticated visitors to /login
│   │   ├── context/
│   │   │   └── AuthContext.jsx          # Firebase Email/Password auth & signup profile initialization
│   │   ├── lib/
│   │   │   ├── api.js                   # Axios client + Firebase ID token request interceptor
│   │   │   └── firebase.js              # Firebase Web SDK setup using VITE_FIREBASE_* vars
│   │   ├── pages/                       # Landing, Login, Signup, Logout, Dashboard, Personal, Business, Learning Hub, AI Mentor
│   │   ├── App.jsx                      # Client-side routes
│   │   ├── index.css                    # Tailwind CSS v4 + fintech styling
│   │   └── main.jsx                     # React root mount
│   ├── .env.example                     # Public frontend environment variable template
│   ├── package.json
│   ├── vercel.json                      # Vercel SPA rewrite rules (when Root Directory = client)
│   └── vite.config.js                   # Vite dev server (:5173) + /api proxy (-> 127.0.0.1:5000)
│
├── server/                              # Backend Node.js + Express API
│   ├── content/
│   │   └── lessons.json                 # Local fallback: 6 INR lessons & 18 MCQs (no GCS billing needed)
│   ├── src/
│   │   ├── config/
│   │   │   └── firebase.js              # Firebase Admin setup (local JSON, Render env JSON, or GCP ADC)
│   │   ├── controllers/                 # Express request/response handlers per feature
│   │   ├── middleware/
│   │   │   └── auth.middleware.js       # Verifies Authorization: Bearer <Firebase ID Token>
│   │   ├── routes/                      # Route definitions mounted under /api in routes/index.js
│   │   ├── services/
│   │   │   ├── simulation.js            # Personal Finance 12-month financial engine
│   │   │   ├── businessSimulation.js    # Business Simulation 12-week deterministic engine
│   │   │   ├── quiz.service.js          # Lesson sanitization, quiz grading, transactional XP & badges
│   │   │   ├── leaderboard.service.js   # Privacy-sanitized Top-10 leaderboard query
│   │   │   ├── storage.js               # Google Cloud Storage loader with local lessons.json fallback
│   │   │   ├── aiProvider.interface.js  # Provider-independent AI adapter registry
│   │   │   ├── groq.adapter.js          # Official groq-sdk adapter (timeout, JSON mode, safe errors)
│   │   │   ├── groq.prompts.js          # PII-free context sanitizers, prompts & output validators
│   │   │   ├── mentor.service.js        # Read-only Firestore reader, ownership checks & rate limiting
│   │   │   ├── profile.service.js       # Student profile init & retrieval (users/{uid})
│   │   │   └── health.service.js        # Returns {"status":"ok"}
│   │   ├── app.js                       # Express app, Helmet, CORS, routes & optional dist serving
│   │   └── index.js                     # Startup Groq registration, 0.0.0.0:$PORT listener & shutdown
│   ├── tests/
│   │   ├── businessSimulation.test.js   # Automated unit tests (Business Simulation)
│   │   ├── learningHub.test.js          # Automated unit tests (Lessons, Quiz/XP, Leaderboard, GCS fallback)
│   │   ├── mentor.test.js               # Automated unit tests (Groq adapter, prompts, errors, read-only)
│   │   ├── deployment.test.js           # Automated unit tests (CORS, Render env credentials, configs)
│   │   ├── production.test.js           # Automated unit tests (All 7 route groups, static serving, ignore files)
│   │   ├── businessSimulation.integration.mjs  # Optional live Firestore test
│   │   ├── learningHub.integration.mjs         # Optional live Firestore test
│   │   └── mentor.live.mjs                     # Optional live Groq + Firestore test
│   ├── .env.example                     # Backend environment variable template
│   └── package.json
│
├── .gitignore                           # Excludes node_modules, .env files, serviceAccountKey.json, dist
├── .dockerignore                        # Excludes secrets & build artifacts from Docker context
├── .gcloudignore                        # Excludes secrets from Cloud Build context
├── Dockerfile                           # Optional multi-stage container build
├── package.json                         # Root helper scripts (install:all, dev, dev:server, dev:client, build, start)
├── render.yaml                          # Render free-tier backend Blueprint
├── vercel.json                          # Root Vercel build & SPA rewrite config
├── SETUP.md                             # Step-by-step fresh-laptop guide for Windows PowerShell
└── README.md                            # This file
```

---

## Prerequisites

Install these tools before running MoneyVerse locally:

1. **Node.js 20+** (recommended: **Node.js 22 LTS**, which includes `npm`) — [nodejs.org](https://nodejs.org/)
2. **Git** — [git-scm.com](https://git-scm.com/)
3. **A free Firebase project** (Spark Plan — no credit card required) — [console.firebase.google.com](https://console.firebase.google.com/)
4. **A free Groq API key** (optional; enables live AI Mentor responses) — [console.groq.com/keys](https://console.groq.com/keys)

Verify your local tools in Windows PowerShell:

```powershell
node -v   # Should print v20.x or v22.x
npm -v    # Should print 10.x or higher
git --version
```

---

## Step-by-Step Local Setup (Windows PowerShell)

> Need a slower, click-by-click walkthrough for a brand-new laptop? Follow **[SETUP.md](SETUP.md)**.

### 1. Clone the Repository

```powershell
git clone https://github.com/Parnika1804/moneyverse.git
cd moneyverse
```

### 2. Install All Dependencies

```powershell
npm run install:all
```

*(This runs `npm install` in the root, `client/`, and `server/`. You can also install each folder separately with `npm install`, `npm --prefix client install`, and `npm --prefix server install`.)*

### 3. Configure Firebase Authentication & Firestore

1. Open [Firebase Console](https://console.firebase.google.com/) and create (or select) a project (free Spark Plan).
2. **Enable Email/Password Auth:** Go to **Build → Authentication → Get started → Sign-in method** → enable **Email/Password**.
3. **Create Cloud Firestore:** Go to **Build → Firestore Database → Create database** → choose a region and start in **Production mode** (the backend accesses Firestore via Admin SDK).
4. **Register a Web App (for frontend):** Go to **Project Settings (gear icon) → General → Your apps → Add app → Web (`</>`)** *(do NOT check Firebase Hosting)*. Copy `apiKey`, `authDomain`, `projectId`, and `appId`.
5. **Generate a Service Account Key (for local backend):** Go to **Project Settings → Service accounts → Generate new private key**. Rename the downloaded file to `serviceAccountKey.json` and place it at `server/serviceAccountKey.json`. *(It is already ignored by `.gitignore` and will never be committed.)*

### 4. Create `.env` Files from the Templates

In Windows PowerShell from the repository root:

```powershell
Copy-Item client\.env.example client\.env
Copy-Item server\.env.example server\.env
```

Now edit both files:

- **`client/.env` (public frontend config only):**
  ```env
  VITE_API_BASE_URL=http://127.0.0.1:5000/api
  VITE_FIREBASE_API_KEY=<your-firebase-web-api-key>
  VITE_FIREBASE_AUTH_DOMAIN=<your-project-id>.firebaseapp.com
  VITE_FIREBASE_PROJECT_ID=<your-project-id>
  VITE_FIREBASE_APP_ID=<your-firebase-web-app-id>
  ```
- **`server/.env` (private backend secrets — never put these in `client/.env`):**
  ```env
  PORT=5000
  NODE_ENV=development
  GCP_PROJECT_ID=<your-project-id>
  CLIENT_URL=http://localhost:5173,http://127.0.0.1:5173
  GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json
  GCS_BUCKET_NAME=
  GROQ_API_KEY=<your-groq-api-key-from-console.groq.com/keys>
  GROQ_MODEL=openai/gpt-oss-120b
  ```
  - **No Google Cloud Storage needed:** Leave `GCS_BUCKET_NAME=` blank. MoneyVerse automatically serves all 6 lessons from `server/content/lessons.json`.
  - **Groq AI is optional locally:** If you leave `GROQ_API_KEY` blank or unchanged, the entire app still works and `/dashboard/ai-mentor` gracefully displays fallback mode.

### 5. Start the Application

Start both servers together in one PowerShell window:

```powershell
npm run dev
```

Or run them in two separate PowerShell tabs for cleaner logs:

```powershell
# Tab 1 — Express Backend API
npm run dev:server

# Tab 2 — Vite React Frontend
npm run dev:client
```

### 6. Local URLs & Health Check

| Target | Local URL | Expected Output |
| --- | --- | --- |
| **Frontend App** | http://localhost:5173 | MoneyVerse landing page with **API Online** badge |
| **Backend API Root** | http://127.0.0.1:5000 | Express backend (`0.0.0.0:5000`) |
| **Health Check (Direct)** | http://127.0.0.1:5000/api/health | `{"status":"ok"}` |
| **Health Check (via Vite Proxy)** | http://localhost:5173/api/health | `{"status":"ok"}` |

Quick PowerShell health check:

```powershell
Invoke-RestMethod http://127.0.0.1:5000/api/health
```

---

## Environment Variables Reference

Always start from [`client/.env.example`](client/.env.example) and [`server/.env.example`](server/.env.example). Both `client/.env` and `server/.env` (along with `server/serviceAccountKey.json`) are listed in [`.gitignore`](.gitignore).

### Frontend Variables (`client/.env` — Public Only)

| Variable | Required | Where to Obtain |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Optional locally / **Yes on Vercel** | Local: `http://127.0.0.1:5000/api` (or omit to use `/api` proxy). Production: your Render URL + `/api`. |
| `VITE_FIREBASE_API_KEY` | Yes | Firebase Console → Project Settings → General → Web App config (`apiKey`) |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | Firebase Console → Web App config (`authDomain`) |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Firebase Console → Web App config (`projectId`) |
| `VITE_FIREBASE_APP_ID` | Yes | Firebase Console → Web App config (`appId`) |

### Backend Variables (`server/.env` — Secrets & Server Runtime)

| Variable | Required | Secret? | Where to Obtain |
| --- | --- | --- | --- |
| `PORT` | Optional | No | Defaults to `5000` locally; injected automatically by Render. |
| `NODE_ENV` | Optional | No | `development` locally, `production` on Render. |
| `GCP_PROJECT_ID` | Yes | No | Firebase Console → Project Settings → General → Project ID. |
| `CLIENT_URL` | Yes (prod) | No | Comma-separated allowed frontend origins (e.g., `https://moneyverse-kappa.vercel.app`). |
| `GOOGLE_APPLICATION_CREDENTIALS` | Local dev | **Yes (file)** | Path to downloaded `server/serviceAccountKey.json` (Firebase Console → Project Settings → Service accounts). |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Render prod | **Yes** | Raw minified JSON or Base64 string of `serviceAccountKey.json` pasted into Render Environment. |
| `GCS_BUCKET_NAME` | Optional | No | Leave empty to use local `server/content/lessons.json` fallback (no billing needed). |
| `GROQ_API_KEY` | For live AI Mentor | **Yes** | [Groq Console → API Keys](https://console.groq.com/keys). Never put in `client/.env` or `VITE_*`. |
| `GROQ_MODEL` | Optional | No | Defaults to `openai/gpt-oss-120b`. |

---

## Testing & Production Build

### 1. Run All Automated Backend Unit Tests (25 Tests — Runs Offline)

```powershell
npm --prefix server test
```

Covers Business Simulation, Learning Hub/Quizzes/XP/Leaderboard, GCS local fallback, Groq AI Mentor (mocked responses, PII stripping, error/404 handling, rate limiting, read-only audit), CORS, Firebase env parsing, and all 7 API route groups.

### 2. Build Frontend for Production

```powershell
npm run build
```

Compiles `client/` into `client/dist/` and verifies there are zero React/Vite/Tailwind errors.

### 3. Optional Live Integration Tests (Require Valid Local `.env` Credentials)

```powershell
# Live Business Simulation + Firestore test
node server/tests/businessSimulation.integration.mjs

# Live Learning Hub + Quiz XP + Leaderboard Firestore test
node server/tests/learningHub.integration.mjs

# Live Groq AI Mentor + Firestore read-only test (requires GROQ_API_KEY in server/.env)
node server/tests/mentor.live.mjs
```

---

## API Endpoints Overview

All protected routes require `Authorization: Bearer <firebase-id-token>`.

| Group | Method & Path | Auth | Purpose |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Returns `{"status":"ok"}` |
| **Profile** | `POST /api/profile/init` | Required | Idempotently creates `users/{uid}` (`₹30,000` wallet, `0 XP`, `Level 1`) |
| **Profile** | `GET /api/profile` | Required | Fetches authenticated student's wallet, XP, level, badges, activities |
| **Personal Finance** | `POST /api/personal/start` | Required | Starts a 12-month simulation run under `users/{uid}/runs/{runId}` |
| **Personal Finance** | `POST /api/personal/step` | Required | Submits `{ runId, savingsPercentage, spendingBudget, loanAmount, repayAmount }` |
| **Personal Finance** | `GET /api/personal/history` | Required | Lists runs (or single run via `?runId=<id>`) |
| **Business Sim** | `POST /api/business/start` | Required | Starts a 12-week `cafe`, `bakery`, or `clothing_store` run (`₹50,000` capital) |
| **Business Sim** | `POST /api/business/step` | Required | Submits `{ runId, restockUnits, sellingPrice, marketingSpend }` |
| **Business Sim** | `GET /api/business/history` | Required | Lists business runs (or single run via `?runId=<id>`) |
| **Learning Hub** | `GET /api/content/lessons` | Required | Returns all 6 lessons (answer keys stripped) with completion progress |
| **Learning Hub** | `POST /api/content/quiz` | Required | Grades `{ lessonId, answers }`, awards XP once per mastered question |
| **Leaderboard** | `GET /api/leaderboard` | Required | Returns Top-10 learners by XP with public fields only |
| **AI Mentor** | `GET /api/mentor/status` | Required | Returns `readOnly: true` and active Groq provider status |
| **AI Mentor** | `GET /api/mentor/runs` | Required | Read-only list of student's Personal Finance runs |
| **AI Mentor** | `GET /api/mentor/runs/:runId` | Required | Ownership-verified Personal Finance run context |
| **AI Mentor** | `GET /api/mentor/business-runs` | Required | Read-only list of student's Business Simulation runs |
| **AI Mentor** | `GET /api/mentor/business-runs/:runId` | Required | Ownership-verified Business Simulation run context |
| **AI Mentor** | `POST /api/mentor/request` | Required | Runs Groq AI for `{ section, runId?, businessRunId?, month? }` (read-only) |

---

## Deploying to Render + Vercel (Free Tier)

1. **Render (Backend API):** Import the repo as a Blueprint (`render.yaml`) or Web Service with Root Directory `server`, Build Command `npm install --omit=dev`, Start Command `npm start`, Health Check Path `/api/health`, and environment variables `NODE_ENV=production`, `GCP_PROJECT_ID`, `CLIENT_URL` (your Vercel URL), `FIREBASE_SERVICE_ACCOUNT_JSON`, `GCS_BUCKET_NAME=""`, `GROQ_API_KEY`, and `GROQ_MODEL=openai/gpt-oss-120b`.
2. **Vercel (Frontend SPA):** Import the repo with Root Directory `client` (uses `client/vercel.json` for SPA routing; root `vercel.json` also supports root deployment), Framework `Vite`, and set `VITE_API_BASE_URL` (your Render URL + `/api`) plus the 4 `VITE_FIREBASE_*` public variables.
3. **Firebase Authorized Domains:** Add your Vercel domain (`moneyverse-kappa.vercel.app`) under **Firebase Console → Authentication → Settings → Authorized domains**.

---

## Common Errors & Fixes

| Symptom / Error | Cause | Fix |
| --- | --- | --- |
| **`Firebase configuration required` banner on Login/Signup** | Missing or placeholder `VITE_FIREBASE_*` values in `client/.env`. | Copy `client/.env.example` to `client/.env`, paste real Web App values from Firebase Console, and restart `npm run dev:client`. |
| **`Authentication service unavailable` / `503` on `/api/profile`** | `server/serviceAccountKey.json` is missing or `GOOGLE_APPLICATION_CREDENTIALS` path is wrong. | Place your Firebase private key JSON at `server/serviceAccountKey.json`, set `GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json` and `GCP_PROJECT_ID` in `server/.env`, and restart `npm run dev:server`. |
| **CORS blocked in browser** | Frontend origin is not in `CLIENT_URL`. | Set `CLIENT_URL=http://localhost:5173,http://127.0.0.1:5173` locally (or your exact `https://<app>.vercel.app` URL on Render) and restart the backend. |
| **PowerShell says `running scripts is disabled` on `npm`** | Windows execution policy restricts `.ps1` shims. | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once in PowerShell, or run commands in Git Bash / Command Prompt. |
| **AI Mentor says `Fallback Mode (Unconfigured)`** | `GROQ_API_KEY` is missing or still a placeholder in `server/.env`. | Add a valid `GROQ_API_KEY` from [console.groq.com/keys](https://console.groq.com/keys) and `GROQ_MODEL=openai/gpt-oss-120b` to `server/.env`, then restart the backend. |
| **AI Mentor returns `503 Configured Groq model is unavailable`** | The model ID in `GROQ_MODEL` was deprecated or unavailable on your Groq account. | Set `GROQ_MODEL=openai/gpt-oss-120b` (or another active chat model listed on your Groq Console) in `server/.env` / Render and restart. |
| **Hosted Render API feels slow on first load** | Render free tier sleeps after 15 minutes of inactivity. | Wait 30–50 seconds for the first request to wake the service, or open `/api/health` first. |
| **Port `5000` or `5173` already in use (`EADDRINUSE`)** | Another process is occupying the port. | Stop the previous terminal running `npm run dev`, or change `PORT` in `server/.env` (and update `VITE_API_BASE_URL` / `client/vite.config.js`). |
