# MoneyVerse — Fresh Laptop Setup Guide (Windows PowerShell)

This step-by-step guide walks a brand-new developer from an empty Windows laptop to a fully running local MoneyVerse app (React frontend + Express backend + Firebase Auth/Firestore + Groq AI Mentor).

---

## Step 1: Install Required Software

1. **Node.js 22 LTS** (includes `npm`): Download and install from [nodejs.org](https://nodejs.org/).
2. **Git for Windows**: Download and install from [git-scm.com](https://git-scm.com/).
3. *(Optional)* **VS Code** or any code editor.

Open **Windows PowerShell** and verify installations:

```powershell
node -v
npm -v
git --version
```

> **Windows PowerShell tip:** If PowerShell blocks `npm` with *"running scripts is disabled on this system"*, run this once:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```

---

## Step 2: Clone & Install Dependencies

```powershell
git clone https://github.com/Parnika1804/moneyverse.git
cd moneyverse
npm run install:all
```

If you prefer installing each package individually:

```powershell
npm install
npm --prefix client install
npm --prefix server install
```

---

## Step 3: Set Up Firebase (Free Spark Plan — No Credit Card)

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project (or ask your teammate to add you to the team's Firebase project).
2. **Enable Email/Password Sign-In:**
   - Open **Build → Authentication → Get started → Sign-in method**.
   - Click **Email/Password**, toggle **Enable**, and click **Save**.
3. **Create Cloud Firestore Database:**
   - Open **Build → Firestore Database → Create database**.
   - Pick a nearby region and click **Enable**.
4. **Get Public Frontend Keys (Web App Config):**
   - Click the **Project Settings (gear icon)** → **General** → scroll to **Your apps**.
   - Click **Add app → Web (`</>`)**, enter a nickname (e.g. `MoneyVerse Web`), leave Firebase Hosting **unchecked**, and click **Register app**.
   - Keep `apiKey`, `authDomain`, `projectId`, and `appId` handy for Step 5.
5. **Download Private Backend Service Account Key:**
   - Click **Project Settings → Service accounts → Generate new private key**.
   - Save the downloaded `.json` file inside the `server` folder as:
     ```text
     server/serviceAccountKey.json
     ```
   - `.gitignore` already ignores `server/serviceAccountKey.json` so Git will never commit it.

---

## Step 4: Get a Free Groq API Key (For AI Mentor)

1. Go to [Groq Console — API Keys](https://console.groq.com/keys) and sign in.
2. Click **Create API Key**, name it `moneyverse-local`, and copy the key (`gsk_...`).
3. Keep it ready for `server/.env` in Step 5 (**never** put it in `client/.env`).

*(If you skip this step, MoneyVerse still runs completely—the AI Mentor page will simply show fallback mode until `GROQ_API_KEY` is added.)*

---

## Step 5: Create & Fill Your `.env` Files

From the repository root (`moneyverse/`) in PowerShell:

```powershell
Copy-Item client\.env.example client\.env
Copy-Item server\.env.example server\.env
```

### A. Edit `client/.env` (Public Frontend Config Only)
```env
VITE_API_BASE_URL=http://127.0.0.1:5000/api
VITE_FIREBASE_API_KEY=paste-firebase-web-api-key-here
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_APP_ID=paste-firebase-web-app-id-here
```

### B. Edit `server/.env` (Private Backend Secrets)
```env
PORT=5000
NODE_ENV=development
GCP_PROJECT_ID=your-project-id
CLIENT_URL=http://localhost:5173,http://127.0.0.1:5173
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json
GCS_BUCKET_NAME=
GROQ_API_KEY=gsk_paste-your-groq-api-key-here
GROQ_MODEL=openai/gpt-oss-120b
```

> **About `GCS_BUCKET_NAME`:** Leave it blank! When empty, MoneyVerse automatically reads all 6 financial literacy lessons from the local bundled file `server/content/lessons.json`—no Google Cloud Storage bucket or billing is needed.

---

## Step 6: Start Frontend & Backend

Option A — **Run both together in one terminal:**
```powershell
npm run dev
```

Option B — **Run in two separate PowerShell tabs (recommended for clear logs):**

Tab 1 (Backend):
```powershell
npm run dev:server
```
Expected log:
```text
MoneyVerse AI Mentor registered with Groq (openai/gpt-oss-120b)
MoneyVerse server listening on http://0.0.0.0:5000 (env=development)
```

Tab 2 (Frontend):
```powershell
npm run dev:client
```
Expected log:
```text
VITE v6.4.6  ready in ... ms
➜  Local:   http://localhost:5173/
```

---

## Step 7: Verify Everything Works

1. **Test the API health endpoint** (in a third PowerShell tab or browser):
   ```powershell
   Invoke-RestMethod http://127.0.0.1:5000/api/health
   ```
   Expected response: `status : ok` (`{"status":"ok"}`).
2. **Open the app:** Visit **http://localhost:5173**. Confirm the top-right badge reads **API Online**.
3. **Create a student account:** Click **Get Started** (`/signup`), register with any email & password, and confirm `/dashboard` opens with **₹30,000** Virtual Wallet, **0 XP**, and **Level 1**.
4. **Try every module:**
   - **Personal Finance** (`/dashboard/personal-finance`) — start a 12-month run and submit Month 1.
   - **Business Simulation** (`/dashboard/business-simulation`) — launch a Café, Bakery, or Clothing Store and submit Week 1.
   - **Learning Hub** (`/dashboard/learning-hub`) — open a lesson, submit the 3-question quiz, and watch your XP & Leaderboard update.
   - **AI Mentor** (`/dashboard/ai-mentor`) — click **Performance Analysis** or **Business Mentor** to test real Groq AI insights.

---

## Step 8: Run Automated Tests & Production Build

```powershell
# Run all 25 backend unit tests (offline)
npm --prefix server test

# Verify the frontend production build
npm run build
```

Optional live Groq + Firestore end-to-end test (creates and cleans up a temporary test user automatically):

```powershell
node server/tests/mentor.live.mjs
```

---

## Security Reminder Before Committing Changes

Verify your secret files are ignored by Git:

```powershell
git status --short
```

You should **never** see `client/.env`, `server/.env`, or `server/serviceAccountKey.json` listed as untracked or modified.
