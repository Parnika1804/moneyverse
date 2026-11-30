import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';
import app from '../src/app.js';
import {
  clearAiProvider,
  getAiProviderStatus,
  registerAiProvider,
} from '../src/services/aiProvider.interface.js';
import {
  DEFAULT_GROQ_MODEL,
  GroqProviderError,
  createGroqAdapter,
  initializeGroqProvider,
  isGroqConfigured,
} from '../src/services/groq.adapter.js';
import { buildGroqMessages } from '../src/services/groq.prompts.js';
import {
  MENTOR_SECTIONS,
  assertRunOwnership,
  checkMentorRateLimit,
  requestMentorAdvisory,
  resetMentorRateLimits,
} from '../src/services/mentor.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function inProcessRequest(method, url, headers = {}) {
  return new Promise((resolve) => {
    const socket = new PassThrough();
    const incoming = new http.IncomingMessage(socket);
    incoming.method = method;
    incoming.url = url;
    incoming.headers = headers;

    const res = new http.ServerResponse(incoming);
    const chunks = [];
    res.write = (c) => {
      chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
      return true;
    };
    res.end = (c) => {
      if (c) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
      resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') });
      return res;
    };

    app(incoming, res);
    incoming.emit('end');
  });
}

const SAMPLE_PERSONAL_RUN = {
  runId: 'pf-run-1',
  uid: 'student-uid-secret',
  email: 'private-student@example.com',
  displayName: 'Private Student',
  completed: false,
  monthsCompleted: 2,
  durationMonths: 12,
  score: 68,
  grade: 'C',
  state: {
    month: 3,
    monthlyIncome: 30000,
    wallet: 24500,
    savings: 12000,
    debt: 4000,
    netWorth: 32500,
    rentAdjustment: 1500,
    monthlyInterestRate: 0.02,
  },
  history: [
    {
      month: 1,
      decision: { savingsPercentage: 20, spendingBudget: 18000, loanAmount: 5000, repayAmount: 0 },
      event: { type: 'rent_increase', title: 'Rent Revision', description: 'Rent rose ₹1,500', impactType: 'expense', amount: 1500 },
      breakdown: {
        incomeReceived: 30000,
        interestAccrued: 0,
        savingsDeposit: 6000,
        spendingBudget: 18000,
        priorRentAdjustmentPaid: 0,
        loanAmount: 5000,
        repayAmount: 0,
        eventIncome: 0,
        eventCost: 1500,
        savingsUsedForEmergency: 0,
        emergencyDebtAdded: 0,
        endingWallet: 39500,
        endingSavings: 6000,
        endingDebt: 5000,
        netWorth: 40500,
      },
      scoreAfterMonth: 55,
    },
    {
      month: 2,
      decision: { savingsPercentage: 20, spendingBudget: 17000, loanAmount: 0, repayAmount: 1100 },
      event: { type: 'medical_emergency', title: 'Clinic Visit', description: 'Clinic bill ₹3,000', impactType: 'expense', amount: 3000 },
      breakdown: {
        incomeReceived: 30000,
        interestAccrued: 100,
        savingsDeposit: 6000,
        spendingBudget: 17000,
        priorRentAdjustmentPaid: 1500,
        loanAmount: 0,
        repayAmount: 1100,
        eventIncome: 0,
        eventCost: 3000,
        savingsUsedForEmergency: 0,
        emergencyDebtAdded: 0,
        endingWallet: 24500,
        endingSavings: 12000,
        endingDebt: 4000,
        netWorth: 32500,
      },
      scoreAfterMonth: 68,
    },
  ],
};

const SAMPLE_BUSINESS_RUN = {
  runId: 'biz-run-1',
  uid: 'student-uid-secret',
  email: 'private-student@example.com',
  businessType: 'bakery',
  businessName: 'Bakery',
  completed: false,
  weeksCompleted: 2,
  durationWeeks: 12,
  score: 76,
  grade: 'B',
  state: {
    week: 3,
    startingCapital: 50000,
    remainingCash: 56400,
    inventory: 10,
    unitCost: 120,
    recommendedPrice: 260,
    minPrice: 120,
    maxPrice: 700,
    weeklyFixedCost: 4000,
    totalRevenue: 39000,
    totalExpenses: 32600,
    totalMarketingSpend: 3000,
    totalProfit: 6400,
    totalUnitsSold: 150,
    unpaidShortfall: 0,
  },
  history: [
    {
      week: 1,
      decision: { restockUnits: 80, sellingPrice: 260, marketingSpend: 1500 },
      event: { type: 'festival_demand', title: 'Festival Surge', impactType: 'demand_boost', extraExpense: 0, discountCredit: 0 },
      breakdown: {
        availableInventory: 80,
        customerDemand: 95,
        unitsSold: 80,
        unmetDemand: 15,
        endingInventory: 0,
        revenue: 20800,
        netRestockCost: 9600,
        marketingCost: 1500,
        fixedCost: 4000,
        eventExpense: 0,
        expenses: 15100,
        profit: 5700,
        remainingCash: 55700,
        unpaidShortfall: 0,
      },
      scoreAfterWeek: 78,
    },
  ],
};

const MOCK_GROQ_RESPONSES = {
  performance_analysis: {
    headline: 'Steady Savings With Manageable Debt',
    summary: 'You built ₹12,000 in savings across 2 months while keeping debt at ₹4,000.',
    metricsInsight: {
      savings: 'Saving 20% (₹6,000/month) builds a reliable reserve.',
      spending: 'Spending ₹17,000–₹18,000 stayed within your ₹30,000 monthly income.',
      debt: 'Your ₹5,000 loan accrued ₹100 in 2% monthly interest before partial repayment.',
    },
    strengths: ['Consistent 20% savings rate', 'Positive ₹32,500 net worth'],
    weaknesses: ['Borrowed ₹5,000 despite holding ₹30,000 starting cash'],
    keyTakeaway: 'Clear the remaining ₹4,000 debt next month to avoid recurring 2% interest.',
  },
  mistake_detection: {
    headline: 'Unnecessary Borrowing Added Interest Cost',
    summary: 'Taking a ₹5,000 loan in Month 1 caused ₹100 in avoidable 2% interest in Month 2.',
    mistakes: [
      {
        title: 'Borrowing With Sufficient Cash',
        month: 1,
        severity: 'medium',
        whatHappened: 'Borrowed ₹5,000 while ending Month 1 with ₹39,500 cash.',
        whyRisky: '2% monthly interest compounds rapidly (>24% annualized).',
        howToFix: 'Use wallet liquidity first and reserve loans only for true shortfalls.',
      },
    ],
    positiveHabits: ['Maintained 20% savings in both months'],
  },
  personalized_advice: {
    headline: 'Eliminate Debt & Build a 3-Month Emergency Fund',
    summary: 'Direct excess wallet cash to close your ₹4,000 loan and grow savings toward ₹90,000.',
    actionPlan: [
      {
        priority: 'high',
        title: 'Pay Off Remaining ₹4,000 Debt',
        recommendation: 'Repay the full ₹4,080 (including 2% interest) in Month 3 from your ₹24,500 wallet.',
        targetMetric: '₹0 debt by Month 3',
        impact: 'Eliminates recurring 2% monthly interest drag.',
      },
    ],
    indianContextTip: 'Keep 3–6 months of essentials in a liquid savings account or sweep-in FD before taking risks.',
  },
  explain_decisions: {
    headline: 'Month 2: Repaying Debt Through a Medical Surprise',
    summary: 'Your ₹1,100 loan repayment reduced debt to ₹4,000 while your wallet absorbed the ₹3,000 clinic bill.',
    decisionImpact: [
      { area: 'Savings', explanation: 'Allocating 20% added ₹6,000 to savings, raising reserves to ₹12,000.' },
      { area: 'Loan Repayment', explanation: 'After ₹100 interest (2% of ₹5,000), repaying ₹1,100 cut principal by ₹1,000.' },
    ],
    eventEffect: 'The ₹3,000 medical emergency was fully absorbed by your wallet without touching savings.',
    nextTimeTip: 'Clearing remaining debt early protects future cash flow against rent increases.',
  },
  financial_challenges: {
    headline: 'Personalized Indian Finance Mastery Challenges',
    summary: 'Three hands-on challenges targeted at debt elimination and emergency resilience.',
    challenges: [
      {
        title: 'Zero-Debt Sprint',
        difficulty: 'Beginner',
        scenario: 'You owe ₹4,000 at 2% monthly interest with ₹24,500 in wallet and ₹30,000 monthly income.',
        goal: 'Reach ₹0 debt within 1 month while still saving at least 20% (₹6,000).',
        hint: 'Check total debt including 2% interest before choosing repayAmount.',
        learningOutcome: 'Debt payoff prioritization',
      },
    ],
  },
  business_mentor: {
    headline: 'Strong Bakery Margins With Stockout Opportunity',
    summary: 'Your Bakery earned ₹6,400 cumulative profit on ₹39,000 revenue with ₹56,400 cash remaining.',
    evaluation: {
      inventory: 'Week 1 sold all 80 units with 15 unmet demand during the festival surge.',
      pricing: '₹260 matches the recommended price and maintains healthy ₹140 unit margin.',
      marketing: '₹1,500 marketing spend drove strong demand above available stock.',
      expensesAndProfitability: 'Fixed cost of ₹4,000/week is comfortably covered by gross profit.',
    },
    strengths: ['Healthy ₹56,400 cash reserve', 'Profitable unit economics (₹140 margin/unit)'],
    risks: ['Stockouts leave revenue on the table during demand surges'],
    recommendations: [
      {
        priority: 'high',
        title: 'Increase Weekly Restock to 95–100 Units',
        action: 'Restock 95 units (₹11,400) when spending ₹1,500 on marketing to capture unmet demand.',
        expectedImpact: 'Captures ~₹3,900 additional weekly revenue without straining cash.',
      },
    ],
  },
};

function createMockGroqClient(handler) {
  return {
    chat: {
      completions: {
        create: handler,
      },
    },
  };
}

test('Auth guards: all /api/mentor/* routes including business-runs require Firebase authentication', async () => {
  for (const [method, endpoint] of [
    ['GET', '/api/mentor/status'],
    ['GET', '/api/mentor/runs'],
    ['GET', '/api/mentor/runs/r1'],
    ['GET', '/api/mentor/business-runs'],
    ['GET', '/api/mentor/business-runs/b1'],
    ['POST', '/api/mentor/request'],
  ]) {
    const res = await inProcessRequest(method, endpoint);
    assert.equal(res.status, 401, `${method} ${endpoint} must require auth`);
  }
});

test('Provider registration & unconfigured fallback: registers Groq only when GROQ_API_KEY is valid', async () => {
  clearAiProvider();
  assert.equal(isGroqConfigured({}), false);
  assert.equal(isGroqConfigured({ GROQ_API_KEY: 'your-groq-api-key' }), false);
  assert.equal(initializeGroqProvider({}), false);
  assert.equal(getAiProviderStatus().configured, false);

  // Fallback response when unconfigured returns advisory: null and readOnly: true
  const fallbackRes = await requestMentorAdvisory(
    'student-uid-secret',
    { section: 'performance_analysis', runId: 'pf-run-1' },
    { loadPersonalRun: async () => ({ run: SAMPLE_PERSONAL_RUN }) },
  );
  assert.equal(fallbackRes.readOnly, true);
  assert.equal(fallbackRes.advisory, null);
  assert.equal(fallbackRes.aiStatus.configured, false);

  // Valid key registers Groq adapter
  assert.equal(initializeGroqProvider({ GROQ_API_KEY: 'gsk_test_valid_key_123' }), true);
  const activeStatus = getAiProviderStatus();
  assert.equal(activeStatus.configured, true);
  assert.equal(activeStatus.model, DEFAULT_GROQ_MODEL);
  assert.match(activeStatus.provider, /Groq/);
  clearAiProvider();
});

test('Privacy & PII stripping: prompts never send uid, email, displayName, tokens, or passwords to Groq', () => {
  const personalMsgs = buildGroqMessages({
    section: 'performance_analysis',
    run: SAMPLE_PERSONAL_RUN,
  });
  const personalSerialized = JSON.stringify(personalMsgs);
  assert.ok(!personalSerialized.includes('student-uid-secret'));
  assert.ok(!personalSerialized.includes('private-student@example.com'));
  assert.ok(!personalSerialized.includes('Private Student'));
  assert.ok(personalSerialized.includes('32500')); // verified financial data IS included

  const bizMsgs = buildGroqMessages({
    section: 'business_mentor',
    businessRun: SAMPLE_BUSINESS_RUN,
  });
  const bizSerialized = JSON.stringify(bizMsgs);
  assert.ok(!bizSerialized.includes('student-uid-secret'));
  assert.ok(!bizSerialized.includes('private-student@example.com'));
  assert.ok(bizSerialized.includes('Bakery'));
});

test('All 5 Personal Finance sections + Business Mentor return validated Groq advisories without mutating run data', async () => {
  clearAiProvider();
  resetMentorRateLimits();

  const personalBefore = JSON.stringify(SAMPLE_PERSONAL_RUN);
  const businessBefore = JSON.stringify(SAMPLE_BUSINESS_RUN);

  let currentSection = '';
  const mockAdapter = createGroqAdapter({
    model: DEFAULT_GROQ_MODEL,
    groqClient: createMockGroqClient(async () => ({
      model: DEFAULT_GROQ_MODEL,
      choices: [{ message: { content: JSON.stringify(MOCK_GROQ_RESPONSES[currentSection]) } }],
    })),
  });
  registerAiProvider(mockAdapter);

  try {
    assert.equal(MENTOR_SECTIONS.length, 6);

    for (const section of [
      'performance_analysis',
      'mistake_detection',
      'personalized_advice',
      'explain_decisions',
      'financial_challenges',
    ]) {
      currentSection = section;
      const res = await requestMentorAdvisory(
        'student-uid-secret',
        {
          section,
          runId: 'pf-run-1',
          ...(section === 'explain_decisions' ? { month: 2 } : {}),
        },
        { loadPersonalRun: async () => ({ run: SAMPLE_PERSONAL_RUN }) },
      );

      assert.equal(res.readOnly, true);
      assert.equal(res.section, section);
      assert.ok(res.advisory?.headline);
      assert.ok(res.advisory?.summary);
      assert.equal(res.advisory.model, DEFAULT_GROQ_MODEL);
    }

    // 6. Business Mentor
    currentSection = 'business_mentor';
    const bizRes = await requestMentorAdvisory(
      'student-uid-secret',
      { section: 'business_mentor', businessRunId: 'biz-run-1' },
      { loadBusinessRun: async () => ({ run: SAMPLE_BUSINESS_RUN }) },
    );
    assert.equal(bizRes.readOnly, true);
    assert.equal(bizRes.section, 'business_mentor');
    assert.equal(bizRes.businessRunId, 'biz-run-1');
    assert.ok(bizRes.advisory?.evaluation?.inventory);
    assert.ok(bizRes.advisory?.recommendations?.length > 0);

    // Financial records must remain completely unchanged
    assert.equal(JSON.stringify(SAMPLE_PERSONAL_RUN), personalBefore);
    assert.equal(JSON.stringify(SAMPLE_BUSINESS_RUN), businessBefore);
  } finally {
    clearAiProvider();
  }
});

test('Error handling: invalid Groq JSON, schema errors, timeouts, 429 rate limits, and 401 auth errors map cleanly without leaking keys', async () => {
  const secretKey = 'gsk_super_secret_should_never_leak';

  // 1. Malformed JSON -> 502
  const badJsonAdapter = createGroqAdapter({
    apiKey: secretKey,
    groqClient: createMockGroqClient(async () => ({
      choices: [{ message: { content: 'not valid json {{{' } }],
    })),
  });
  await assert.rejects(
    () => badJsonAdapter.generateAdvisory({ section: 'performance_analysis', run: SAMPLE_PERSONAL_RUN }),
    (err) => err instanceof GroqProviderError && err.statusCode === 502 && !err.message.includes(secretKey),
  );

  // 2. Missing required fields -> 502
  const badSchemaAdapter = createGroqAdapter({
    apiKey: secretKey,
    groqClient: createMockGroqClient(async () => ({
      choices: [{ message: { content: JSON.stringify({ headline: 'Only headline' }) } }],
    })),
  });
  await assert.rejects(
    () => badSchemaAdapter.generateAdvisory({ section: 'performance_analysis', run: SAMPLE_PERSONAL_RUN }),
    (err) => err instanceof GroqProviderError && err.statusCode === 502,
  );

  // 3. Timeout / AbortError -> 504
  const timeoutAdapter = createGroqAdapter({
    apiKey: secretKey,
    groqClient: createMockGroqClient(async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }),
  });
  await assert.rejects(
    () => timeoutAdapter.generateAdvisory({ section: 'performance_analysis', run: SAMPLE_PERSONAL_RUN }),
    (err) => err instanceof GroqProviderError && err.statusCode === 504,
  );

  // 4. Upstream 429 rate limit -> 429
  const rateLimitAdapter = createGroqAdapter({
    apiKey: secretKey,
    groqClient: createMockGroqClient(async () => {
      const err = new Error('Rate limit exceeded');
      err.status = 429;
      throw err;
    }),
  });
  await assert.rejects(
    () => rateLimitAdapter.generateAdvisory({ section: 'performance_analysis', run: SAMPLE_PERSONAL_RUN }),
    (err) => err instanceof GroqProviderError && err.statusCode === 429,
  );

  // 5. Upstream 401 -> 503 without exposing API key
  const authFailAdapter = createGroqAdapter({
    apiKey: secretKey,
    groqClient: createMockGroqClient(async () => {
      const err = new Error(`Invalid API key: ${secretKey}`);
      err.status = 401;
      throw err;
    }),
  });
  await assert.rejects(
    () => authFailAdapter.generateAdvisory({ section: 'performance_analysis', run: SAMPLE_PERSONAL_RUN }),
    (err) => err instanceof GroqProviderError && err.statusCode === 503 && !err.message.includes(secretKey),
  );

  // 6. Upstream 404 model_not_found -> 503 with safe message and no key leak
  const modelNotFoundAdapter = createGroqAdapter({
    apiKey: secretKey,
    model: 'retired-model-id',
    groqClient: createMockGroqClient(async () => {
      const err = new Error('The model `retired-model-id` does not exist');
      err.status = 404;
      err.error = { error: { code: 'model_not_found', type: 'invalid_request_error' } };
      throw err;
    }),
  });
  await assert.rejects(
    () => modelNotFoundAdapter.generateAdvisory({ section: 'performance_analysis', run: SAMPLE_PERSONAL_RUN }),
    (err) =>
      err instanceof GroqProviderError &&
      err.statusCode === 503 &&
      /GROQ_MODEL/.test(err.message) &&
      !err.message.includes(secretKey),
  );
});

test('Rate limiting, ownership enforcement, and static read-only Firestore audit', () => {
  resetMentorRateLimits();

  // Per-user rate limit
  const now = Date.now();
  checkMentorRateLimit('rate-user', { now, maxRequests: 2 });
  checkMentorRateLimit('rate-user', { now: now + 100, maxRequests: 2 });
  assert.throws(
    () => checkMentorRateLimit('rate-user', { now: now + 200, maxRequests: 2 }),
    (err) => err.statusCode === 429,
  );
  resetMentorRateLimits();

  // Run ownership
  assert.doesNotThrow(() => assertRunOwnership('u1', { uid: 'u1' }));
  assert.throws(() => assertRunOwnership('u2', { uid: 'u1' }), (err) => err.statusCode === 403);

  // Zero Firestore writes in mentor/groq services
  for (const filename of ['mentor.service.js', 'groq.adapter.js', 'groq.prompts.js']) {
    const src = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'services', filename), 'utf8');
    assert.ok(!/\.(set|update|delete|add)\s*\(/.test(src) || filename === 'mentor.service.js' && !/\.doc\([^)]*\)\.(set|update|delete)\s*\(/.test(src));
    assert.ok(!/runTransaction/.test(src), `${filename} must never run write transactions`);
    assert.ok(!/simulation\.js|businessSimulation\.js/.test(src), `${filename} must not import simulation mutations`);
  }
});
