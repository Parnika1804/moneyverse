/**
 * Prompt builders, PII-free context sanitizers, and strict JSON output validators
 * for MoneyVerse's Groq AI Mentor.
 *
 * Read-only guarantee: only verified backend simulation metrics are serialized;
 * no Firebase tokens, emails, UIDs, passwords, or personal identifiers are ever sent.
 */

const SYSTEM_BASE = [
  'You are the MoneyVerse AI Financial Mentor for Indian students and young earners.',
  'Always use Indian financial context and Indian Rupees (₹ / INR).',
  'You are STRICTLY READ-ONLY: never claim you modified, updated, or recalculated wallet balances, savings, debt, inventory, cash, or scores.',
  'Ground every observation strictly in the verified simulation numbers provided in the user JSON context. Never invent months, weeks, or numbers that are not in the data.',
  'Keep explanations clear, encouraging, practical, and beginner-friendly.',
  'Voice: talk to the student directly as "you", in short plain sentences, like a sharp older friend. No corporate or report language, no filler words such as robust, leverage, foster, delve, holistic or journey.',
  'Write every headline and title in sentence case (only the first word and proper nouns capitalised), under 10 words, and make it specific to this run (for example "Your savings carried you; interest nibbled at it").',
  'Format money with the ₹ sign and Indian digit grouping, for example ₹1,58,593 and ₹30,000, never ₹158,593. Round to whole rupees.',
  'Name real months and amounts from the data instead of general advice. One concrete next step beats three vague ones.',
  'Respond with ONLY a single valid JSON object matching the exact requested schema — no markdown fences, no commentary outside JSON.',
].join(' ');

export function sanitizePersonalRunForPrompt(run) {
  if (!run || typeof run !== 'object') return null;

  const history = Array.isArray(run.history)
    ? run.history.map((entry) => ({
        month: entry.month,
        decision: entry.decision
          ? {
              savingsPercentage: entry.decision.savingsPercentage,
              spendingBudget: entry.decision.spendingBudget,
              loanAmount: entry.decision.loanAmount,
              repayAmount: entry.decision.repayAmount,
            }
          : null,
        event: entry.event
          ? {
              type: entry.event.type,
              title: entry.event.title,
              impactType: entry.event.impactType,
              amount: entry.event.amount,
            }
          : null,
        breakdown: entry.breakdown
          ? {
              incomeReceived: entry.breakdown.incomeReceived,
              interestAccrued: entry.breakdown.interestAccrued,
              savingsDeposit: entry.breakdown.savingsDeposit,
              spendingBudget: entry.breakdown.spendingBudget,
              priorRentAdjustmentPaid: entry.breakdown.priorRentAdjustmentPaid,
              loanAmount: entry.breakdown.loanAmount,
              repayAmount: entry.breakdown.repayAmount,
              eventIncome: entry.breakdown.eventIncome,
              eventCost: entry.breakdown.eventCost,
              savingsUsedForEmergency: entry.breakdown.savingsUsedForEmergency,
              emergencyDebtAdded: entry.breakdown.emergencyDebtAdded,
              endingWallet: entry.breakdown.endingWallet,
              endingSavings: entry.breakdown.endingSavings,
              endingDebt: entry.breakdown.endingDebt,
              netWorth: entry.breakdown.netWorth,
            }
          : null,
        scoreAfterMonth: entry.scoreAfterMonth,
      }))
    : [];

  return {
    type: 'personal_finance',
    completed: Boolean(run.completed),
    monthsCompleted: run.monthsCompleted ?? history.length,
    durationMonths: run.durationMonths ?? 12,
    score: run.score ?? null,
    grade: run.grade ?? null,
    currentState: run.state
      ? {
          month: run.state.month,
          monthlyIncome: run.state.monthlyIncome,
          wallet: run.state.wallet,
          savings: run.state.savings,
          debt: run.state.debt,
          netWorth: run.state.netWorth,
          rentAdjustment: run.state.rentAdjustment,
          monthlyInterestRate: run.state.monthlyInterestRate,
        }
      : null,
    history,
  };
}

export function sanitizeBusinessRunForPrompt(run) {
  if (!run || typeof run !== 'object') return null;

  const history = Array.isArray(run.history)
    ? run.history.map((entry) => ({
        week: entry.week,
        decision: entry.decision
          ? {
              restockUnits: entry.decision.restockUnits,
              sellingPrice: entry.decision.sellingPrice,
              marketingSpend: entry.decision.marketingSpend,
            }
          : null,
        event: entry.event
          ? {
              type: entry.event.type,
              title: entry.event.title,
              impactType: entry.event.impactType,
              extraExpense: entry.event.extraExpense,
              discountCredit: entry.event.discountCredit,
            }
          : null,
        breakdown: entry.breakdown
          ? {
              availableInventory: entry.breakdown.availableInventory,
              customerDemand: entry.breakdown.customerDemand,
              unitsSold: entry.breakdown.unitsSold,
              unmetDemand: entry.breakdown.unmetDemand,
              endingInventory: entry.breakdown.endingInventory,
              revenue: entry.breakdown.revenue,
              netRestockCost: entry.breakdown.netRestockCost,
              marketingCost: entry.breakdown.marketingCost,
              fixedCost: entry.breakdown.fixedCost,
              eventExpense: entry.breakdown.eventExpense,
              expenses: entry.breakdown.expenses,
              profit: entry.breakdown.profit,
              remainingCash: entry.breakdown.remainingCash,
              unpaidShortfall: entry.breakdown.unpaidShortfall,
            }
          : null,
        scoreAfterWeek: entry.scoreAfterWeek,
      }))
    : [];

  return {
    type: 'business_simulation',
    businessType: run.businessType || run.state?.businessType || null,
    businessName: run.businessName || run.state?.businessName || null,
    completed: Boolean(run.completed),
    weeksCompleted: run.weeksCompleted ?? history.length,
    durationWeeks: run.durationWeeks ?? 12,
    score: run.score ?? null,
    grade: run.grade ?? null,
    currentState: run.state
      ? {
          week: run.state.week,
          startingCapital: run.state.startingCapital,
          remainingCash: run.state.remainingCash,
          inventory: run.state.inventory,
          unitCost: run.state.unitCost,
          recommendedPrice: run.state.recommendedPrice,
          minPrice: run.state.minPrice,
          maxPrice: run.state.maxPrice,
          weeklyFixedCost: run.state.weeklyFixedCost,
          totalRevenue: run.state.totalRevenue,
          totalExpenses: run.state.totalExpenses,
          totalMarketingSpend: run.state.totalMarketingSpend,
          totalProfit: run.state.totalProfit,
          totalUnitsSold: run.state.totalUnitsSold,
          unpaidShortfall: run.state.unpaidShortfall,
        }
      : null,
    history,
  };
}

function sanitizeMonthEntryForPrompt(entry) {
  if (!entry || typeof entry !== 'object') return null;
  return {
    month: entry.month,
    decision: entry.decision || null,
    event: entry.event
      ? {
          type: entry.event.type,
          title: entry.event.title,
          description: entry.event.description,
          impactType: entry.event.impactType,
          amount: entry.event.amount,
        }
      : null,
    breakdown: entry.breakdown || null,
    scoreAfterMonth: entry.scoreAfterMonth ?? null,
  };
}

const SECTION_SPECS = {
  performance_analysis: {
    task: 'Analyse the student personal finance simulation. Explain savings, spending, debt, and overall financial performance, and identify concrete strengths and weaknesses.',
    schemaDescription: `{
  "headline": "string (short title)",
  "summary": "string (2-3 concise sentences grounded in INR numbers)",
  "metricsInsight": {
    "savings": "string (assessment of savings rate & reserve)",
    "spending": "string (assessment of spending discipline)",
    "debt": "string (assessment of debt & 2% interest impact)"
  },
  "strengths": ["string (2-4 concrete strengths)"],
  "weaknesses": ["string (2-4 concrete weaknesses or improvement areas)"],
  "keyTakeaway": "string (one memorable takeaway)"
}`,
  },
  mistake_detection: {
    task: 'Detect risky spending, unnecessary debt, high interest costs, low savings decisions, or emergency shortfalls from the simulation history. Explain clearly why each decision was risky and how to fix it.',
    schemaDescription: `{
  "headline": "string",
  "summary": "string",
  "mistakes": [
    {
      "title": "string",
      "month": "number or null (specific month number if applicable)",
      "severity": "high | medium | low",
      "whatHappened": "string (reference exact recorded numbers)",
      "whyRisky": "string",
      "howToFix": "string"
    }
  ],
  "positiveHabits": ["string (1-3 good habits observed)"]
}`,
  },
  personalized_advice: {
    task: 'Generate practical, personalized financial recommendations based on the student simulation history using Indian financial context and INR (e.g., emergency fund in savings/FD, 50/30/20 rule, avoiding 2% monthly debt compounding, inflation resilience).',
    schemaDescription: `{
  "headline": "string",
  "summary": "string",
  "actionPlan": [
    {
      "priority": "high | medium | low",
      "title": "string",
      "recommendation": "string (specific and actionable in ₹)",
      "targetMetric": "string (e.g. 'Save 25% of ₹30,000 = ₹7,500/mo')",
      "impact": "string"
    }
  ],
  "indianContextTip": "string (practical tip tailored to India & INR)"
}`,
  },
  explain_decisions: {
    task: 'Explain the consequences of the selected month decisions in plain, jargon-free language using the exact recorded decision, unexpected event, and breakdown numbers.',
    schemaDescription: `{
  "headline": "string",
  "summary": "string (plain-language overview of what happened in the selected month)",
  "decisionImpact": [
    {
      "area": "string (e.g. Savings, Spending Budget, Loan/Repayment, Unexpected Event)",
      "explanation": "string (simple cause-and-effect explanation with ₹ values)"
    }
  ],
  "eventEffect": "string (how the monthly event affected wallet/savings/debt)",
  "nextTimeTip": "string (one practical suggestion for similar months)"
}`,
  },
  financial_challenges: {
    task: 'Generate 3 personalized, realistic financial learning challenges tailored to the student simulation patterns (or beginner Indian personal finance fundamentals if no run history exists). Challenges are purely educational scenarios and never mutate balances.',
    schemaDescription: `{
  "headline": "string",
  "summary": "string",
  "challenges": [
    {
      "title": "string",
      "difficulty": "Beginner | Intermediate | Advanced",
      "scenario": "string (realistic Indian Rupee ₹ scenario)",
      "goal": "string (measurable financial target for the student to aim for)",
      "hint": "string",
      "learningOutcome": "string"
    }
  ]
}`,
  },
  business_mentor: {
    task: 'Analyse the student business simulation data (Café, Bakery, or Clothing Store). Evaluate inventory management, pricing strategy, marketing ROI, expenses, and profitability, and provide actionable business recommendations in Indian Rupees (₹).',
    schemaDescription: `{
  "headline": "string",
  "summary": "string (2-3 sentences grounded in actual revenue, profit, cash, and score)",
  "evaluation": {
    "inventory": "string (stockouts, unmet demand, or overstock analysis)",
    "pricing": "string (pricing vs recommended price and demand impact)",
    "marketing": "string (marketing spend effectiveness)",
    "expensesAndProfitability": "string (fixed costs, margins, events, and net profit/loss)"
  },
  "strengths": ["string (2-3 strengths)"],
  "risks": ["string (2-3 business risks observed)"],
  "recommendations": [
    {
      "priority": "high | medium | low",
      "title": "string",
      "action": "string (concrete weekly adjustment in ₹ or units)",
      "expectedImpact": "string"
    }
  ]
}`,
  },
};

export function buildGroqMessages({ section, run = null, businessRun = null, selectedMonthEntry = null }) {
  const spec = SECTION_SPECS[section];
  if (!spec) {
    throw new Error(`Unsupported mentor section "${section}".`);
  }

  const contextPayload =
    section === 'business_mentor'
      ? { businessSimulation: sanitizeBusinessRunForPrompt(businessRun) }
      : {
          personalFinanceSimulation: sanitizePersonalRunForPrompt(run),
          ...(selectedMonthEntry
            ? { selectedMonth: sanitizeMonthEntryForPrompt(selectedMonthEntry) }
            : {}),
        };

  const systemContent = `${SYSTEM_BASE}\n\nTASK:\n${spec.task}\n\nREQUIRED JSON SCHEMA:\n${spec.schemaDescription}`;
  const userContent = `VERIFIED READ-ONLY SIMULATION DATA (JSON):\n${JSON.stringify(contextPayload)}`;

  return [
    { role: 'system', content: systemContent },
    { role: 'user', content: userContent },
  ];
}

function asNonEmptyString(value, fallback = '') {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function asStringArray(value, maxItems = 6) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, maxItems);
}

function normalizePriority(value) {
  const lowered = String(value || '').toLowerCase();
  if (lowered === 'high' || lowered === 'medium' || lowered === 'low') return lowered;
  return 'medium';
}

function normalizeDifficulty(value) {
  const lowered = String(value || '').toLowerCase();
  if (lowered === 'beginner') return 'Beginner';
  if (lowered === 'advanced') return 'Advanced';
  return 'Intermediate';
}

/**
 * Validates and normalizes structured JSON returned by Groq so the frontend
 * always receives a safe, consistent advisory payload.
 */
export function validateAdvisoryOutput(section, parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('AI response must be a JSON object.');
  }

  const headline = asNonEmptyString(parsed.headline);
  const summary = asNonEmptyString(parsed.summary);
  if (!headline || !summary) {
    throw new Error('AI response is missing required "headline" or "summary" fields.');
  }

  switch (section) {
    case 'performance_analysis': {
      const m = parsed.metricsInsight && typeof parsed.metricsInsight === 'object' ? parsed.metricsInsight : {};
      return {
        headline,
        summary,
        metricsInsight: {
          savings: asNonEmptyString(m.savings, 'No savings commentary provided.'),
          spending: asNonEmptyString(m.spending, 'No spending commentary provided.'),
          debt: asNonEmptyString(m.debt, 'No debt commentary provided.'),
        },
        strengths: asStringArray(parsed.strengths),
        weaknesses: asStringArray(parsed.weaknesses),
        keyTakeaway: asNonEmptyString(parsed.keyTakeaway, summary),
      };
    }

    case 'mistake_detection': {
      const mistakes = Array.isArray(parsed.mistakes)
        ? parsed.mistakes
            .filter((item) => item && typeof item === 'object')
            .slice(0, 6)
            .map((item) => ({
              title: asNonEmptyString(item.title, 'Financial Risk'),
              month: typeof item.month === 'number' && Number.isInteger(item.month) ? item.month : null,
              severity: normalizePriority(item.severity),
              whatHappened: asNonEmptyString(item.whatHappened),
              whyRisky: asNonEmptyString(item.whyRisky),
              howToFix: asNonEmptyString(item.howToFix),
            }))
            .filter((item) => item.whatHappened || item.whyRisky)
        : [];

      return {
        headline,
        summary,
        mistakes,
        positiveHabits: asStringArray(parsed.positiveHabits),
      };
    }

    case 'personalized_advice': {
      const actionPlan = Array.isArray(parsed.actionPlan)
        ? parsed.actionPlan
            .filter((item) => item && typeof item === 'object')
            .slice(0, 6)
            .map((item) => ({
              priority: normalizePriority(item.priority),
              title: asNonEmptyString(item.title, 'Recommendation'),
              recommendation: asNonEmptyString(item.recommendation),
              targetMetric: asNonEmptyString(item.targetMetric),
              impact: asNonEmptyString(item.impact),
            }))
            .filter((item) => item.recommendation)
        : [];

      if (actionPlan.length === 0) {
        throw new Error('AI response for personalized_advice must include at least one recommendation.');
      }

      return {
        headline,
        summary,
        actionPlan,
        indianContextTip: asNonEmptyString(parsed.indianContextTip),
      };
    }

    case 'explain_decisions': {
      const decisionImpact = Array.isArray(parsed.decisionImpact)
        ? parsed.decisionImpact
            .filter((item) => item && typeof item === 'object')
            .slice(0, 6)
            .map((item) => ({
              area: asNonEmptyString(item.area, 'Decision'),
              explanation: asNonEmptyString(item.explanation),
            }))
            .filter((item) => item.explanation)
        : [];

      return {
        headline,
        summary,
        decisionImpact,
        eventEffect: asNonEmptyString(parsed.eventEffect),
        nextTimeTip: asNonEmptyString(parsed.nextTimeTip),
      };
    }

    case 'financial_challenges': {
      const challenges = Array.isArray(parsed.challenges)
        ? parsed.challenges
            .filter((item) => item && typeof item === 'object')
            .slice(0, 5)
            .map((item) => ({
              title: asNonEmptyString(item.title, 'Financial Challenge'),
              difficulty: normalizeDifficulty(item.difficulty),
              scenario: asNonEmptyString(item.scenario),
              goal: asNonEmptyString(item.goal),
              hint: asNonEmptyString(item.hint),
              learningOutcome: asNonEmptyString(item.learningOutcome),
            }))
            .filter((item) => item.scenario && item.goal)
        : [];

      if (challenges.length === 0) {
        throw new Error('AI response for financial_challenges must include at least one challenge.');
      }

      return {
        headline,
        summary,
        challenges,
      };
    }

    case 'business_mentor': {
      const ev = parsed.evaluation && typeof parsed.evaluation === 'object' ? parsed.evaluation : {};
      const recommendations = Array.isArray(parsed.recommendations)
        ? parsed.recommendations
            .filter((item) => item && typeof item === 'object')
            .slice(0, 6)
            .map((item) => ({
              priority: normalizePriority(item.priority),
              title: asNonEmptyString(item.title, 'Business Action'),
              action: asNonEmptyString(item.action),
              expectedImpact: asNonEmptyString(item.expectedImpact),
            }))
            .filter((item) => item.action)
        : [];

      return {
        headline,
        summary,
        evaluation: {
          inventory: asNonEmptyString(ev.inventory, 'No inventory commentary provided.'),
          pricing: asNonEmptyString(ev.pricing, 'No pricing commentary provided.'),
          marketing: asNonEmptyString(ev.marketing, 'No marketing commentary provided.'),
          expensesAndProfitability: asNonEmptyString(
            ev.expensesAndProfitability,
            'No expense/profitability commentary provided.',
          ),
        },
        strengths: asStringArray(parsed.strengths),
        risks: asStringArray(parsed.risks),
        recommendations,
      };
    }

    default:
      throw new Error(`Unsupported mentor section "${section}".`);
  }
}
