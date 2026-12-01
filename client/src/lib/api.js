import axios from 'axios';
import { auth } from './firebase';

function resolveApiBaseUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return '/api';
  }
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

const baseURL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const api = axios.create({
  baseURL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const getCache = new Map();
const CACHE_TTL_MS = 30_000;

export function clearApiCache() {
  getCache.clear();
}

api.interceptors.request.use(async (config) => {
  if (config.method && config.method.toLowerCase() !== 'get') {
    getCache.clear();
  }

  const url = config.url || '';
  if (url === '/health' || url.endsWith('/health')) {
    return config;
  }

  const currentUser = auth?.currentUser;
  if (currentUser) {
    const idToken = await currentUser.getIdToken();
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${idToken}`;
  }

  return config;
});

export function peekApiCache(url, params = null) {
  const uid = auth?.currentUser?.uid || 'anon';
  const key = `${uid}:${url}:${JSON.stringify(params)}`;
  const hit = getCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.data;
  }
  return null;
}

async function cachedGet(url, config) {
  const uid = auth?.currentUser?.uid || 'anon';
  const key = `${uid}:${url}:${JSON.stringify(config?.params || null)}`;
  const hit = getCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.data;
  }
  const { data } = await api.get(url, config);
  getCache.set(key, { data, at: Date.now() });
  return data;
}

export async function fetchHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function initProfile(payload = {}) {
  const { data } = await api.post('/profile/init', payload);
  return data;
}

export async function fetchProfile() {
  return cachedGet('/profile');
}

export async function startPersonalSimulation() {
  const { data } = await api.post('/personal/start');
  return data;
}

export async function stepPersonalSimulation({
  runId,
  savingsPercentage,
  spendingBudget,
  loanAmount,
  repayAmount,
}) {
  const { data } = await api.post('/personal/step', {
    runId,
    savingsPercentage,
    spendingBudget,
    loanAmount,
    repayAmount,
  });
  return data;
}

export async function fetchPersonalHistory(runId = null) {
  const params = runId ? { runId } : undefined;
  return cachedGet('/personal/history', { params });
}

export async function fetchMentorRuns() {
  return cachedGet('/mentor/runs');
}

export async function fetchMentorRunContext(runId) {
  return cachedGet(`/mentor/runs/${encodeURIComponent(runId)}`);
}

export async function fetchMentorBusinessRuns() {
  return cachedGet('/mentor/business-runs');
}

export async function fetchMentorBusinessRunContext(runId) {
  return cachedGet(`/mentor/business-runs/${encodeURIComponent(runId)}`);
}

export async function requestMentorAdvisory({
  section,
  runId = null,
  businessRunId = null,
  month = null,
}) {
  const { data } = await api.post('/mentor/request', {
    section,
    runId,
    businessRunId,
    month,
  });
  return data;
}

export async function startBusinessSimulation(businessType) {
  const { data } = await api.post('/business/start', { businessType });
  return data;
}

export async function stepBusinessSimulation({
  runId,
  restockUnits,
  sellingPrice,
  marketingSpend,
}) {
  const { data } = await api.post('/business/step', {
    runId,
    restockUnits,
    sellingPrice,
    marketingSpend,
  });
  return data;
}

export async function fetchBusinessHistory(runId = null) {
  const params = runId ? { runId } : undefined;
  return cachedGet('/business/history', { params });
}

export async function fetchLessons() {
  return cachedGet('/content/lessons');
}

export async function submitLessonQuiz({ lessonId, answers }) {
  const { data } = await api.post('/content/quiz', {
    lessonId,
    answers,
  });
  return data;
}

export async function fetchLeaderboard() {
  return cachedGet('/leaderboard');
}
