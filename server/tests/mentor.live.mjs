/**
 * Live End-to-End Groq AI Mentor + Firebase Auth + Firestore verification script.
 * Requires GROQ_API_KEY in server/.env alongside Firebase credentials.
 *
 * Usage: node server/tests/mentor.live.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { getAdminAuth, getDb } from '../src/config/firebase.js';
import { initializeGroqProvider, isGroqConfigured } from '../src/services/groq.adapter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

if (!isGroqConfigured(process.env)) {
  console.error('GROQ_API_KEY is not configured in server/.env. Add a valid key to run the live Groq API test.');
  process.exit(1);
}

const registered = initializeGroqProvider(process.env);
assert.equal(registered, true, 'Groq provider should register when GROQ_API_KEY is configured');

const clientEnvPath = path.resolve(__dirname, '..', '..', 'client', '.env');
const clientEnvRaw = fs.readFileSync(clientEnvPath, 'utf8');
const apiKeyMatch = clientEnvRaw.match(/^VITE_FIREBASE_API_KEY=(.+)$/m);
const firebaseApiKey = apiKeyMatch ? apiKeyMatch[1].trim() : '';
assert.ok(firebaseApiKey, 'VITE_FIREBASE_API_KEY must exist in client/.env');

const adminAuth = getAdminAuth();
const db = getDb();

let server = null;
let testUid = null;
let personalRunId = null;
let businessRunId = null;

try {
  const email = `groq-live-${Date.now()}@moneyverse.test`;
  const password = `MvGroq!${Date.now()}`;
  const signUpRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(firebaseApiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  const tokenData = await signUpRes.json();
  assert.equal(signUpRes.status, 200);
  testUid = tokenData.localId;
  const idToken = tokenData.idToken;

  server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };

  // 1. Create a real Personal Finance run + Month 1 step
  const pStart = await (await fetch(`${baseUrl}/personal/start`, { method: 'POST', headers: authHeaders })).json();
  personalRunId = pStart.runId;
  await fetch(`${baseUrl}/personal/step`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      runId: personalRunId,
      savingsPercentage: 20,
      spendingBudget: 16000,
      loanAmount: 5000,
      repayAmount: 0,
    }),
  });

  // 2. Create a real Business Simulation run + Week 1 step
  const bStart = await (
    await fetch(`${baseUrl}/business/start`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ businessType: 'cafe' }),
    })
  ).json();
  businessRunId = bStart.runId;
  await fetch(`${baseUrl}/business/step`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      runId: businessRunId,
      restockUnits: 80,
      sellingPrice: 180,
      marketingSpend: 1500,
    }),
  });

  // Snapshot Firestore records BEFORE Groq calls
  const pBefore = JSON.stringify((await db.collection('users').doc(testUid).collection('runs').doc(personalRunId).get()).data().state);
  const bBefore = JSON.stringify((await db.collection('users').doc(testUid).collection('businessRuns').doc(businessRunId).get()).data().state);

  // 3. Real Groq API call — Performance Analysis
  const perfRes = await fetch(`${baseUrl}/mentor/request`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ section: 'performance_analysis', runId: personalRunId }),
  });
  const perfBody = await perfRes.json();
  assert.equal(perfRes.status, 200, `Performance analysis failed: ${JSON.stringify(perfBody)}`);
  assert.equal(perfBody.aiStatus.configured, true);
  assert.ok(perfBody.advisory?.headline && perfBody.advisory?.summary);
  console.log(`LIVE GROQ PASS (performance_analysis): "${perfBody.advisory.headline}" [${perfBody.advisory.model}]`);

  // 4. Real Groq API call — Business Mentor
  const bizRes = await fetch(`${baseUrl}/mentor/request`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ section: 'business_mentor', businessRunId }),
  });
  const bizBody = await bizRes.json();
  assert.equal(bizRes.status, 200, `Business mentor failed: ${JSON.stringify(bizBody)}`);
  assert.ok(bizBody.advisory?.headline && bizBody.advisory?.evaluation?.inventory);
  console.log(`LIVE GROQ PASS (business_mentor): "${bizBody.advisory.headline}" [${bizBody.advisory.model}]`);

  // 5. Verify Firestore financial records are byte-for-byte unchanged
  const pAfter = JSON.stringify((await db.collection('users').doc(testUid).collection('runs').doc(personalRunId).get()).data().state);
  const bAfter = JSON.stringify((await db.collection('users').doc(testUid).collection('businessRuns').doc(businessRunId).get()).data().state);
  assert.equal(pAfter, pBefore, 'Personal finance state must remain unchanged after Groq calls');
  assert.equal(bAfter, bBefore, 'Business state must remain unchanged after Groq calls');
  console.log('LIVE GROQ PASS: Firestore financial records verified 100% read-only and unchanged');
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (testUid && personalRunId) {
    await db.collection('users').doc(testUid).collection('runs').doc(personalRunId).delete().catch(() => {});
  }
  if (testUid && businessRunId) {
    await db.collection('users').doc(testUid).collection('businessRuns').doc(businessRunId).delete().catch(() => {});
  }
  if (testUid) await adminAuth.deleteUser(testUid).catch(() => {});
}
