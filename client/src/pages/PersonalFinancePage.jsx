import Silk from '../components/Silk';
import YearStrip from '../components/personal/YearStrip';
import { CountINR } from '../components/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  Loader2,
  PiggyBank,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Wallet,
  Stethoscope,
  TrendingUp,
  Home,
  Gift,
  Briefcase,
} from 'lucide-react';
import {
  fetchPersonalHistory,
  peekApiCache,
  startPersonalSimulation,
  stepPersonalSimulation,
} from '../lib/api';
import EventModal from '../components/personal/EventModal';
import FinancialCharts from '../components/personal/FinancialCharts';
import FinalResultsView from '../components/personal/FinalResultsView';
import MonthTimeline from '../components/personal/MonthTimeline';
import { formatDateTime, formatINR } from '../components/personal/formatters';

function extractApiError(err, fallback) {
  return err?.response?.data?.error || err?.message || fallback;
}

function parseNonNegativeInput(rawValue) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    return 0;
  }
  const num = Number(rawValue);
  return Number.isFinite(num) ? num : NaN;
}

/**
 * Every surprise as a range of rupees: costs reach left from ₹0, money in reaches right.
 * Same scale on both sides, so a clinic bill visibly outweighs a side job.
 */
const SURPRISES = [
  { icon: Stethoscope, title: 'Medical bill', min: 2500, max: 7500, out: true },
  { icon: Home, title: 'Rent rises', min: 1500, max: 3000, out: true, note: 'every month after' },
  { icon: TrendingUp, title: 'Prices go up', min: 800, max: 2000, out: true },
  { icon: Gift, title: 'Bonus', min: 3000, max: 7000 },
  { icon: Briefcase, title: 'Side income', min: 2000, max: 5500 },
];
const SURPRISE_MAX = 8000;

function SurpriseRanges() {
  const k = (v) => (v < 1000 ? `₹${v}` : `₹${(v / 1000).toLocaleString('en-IN', { maximumFractionDigits: 1 })}k`);
  return (
    <div className="mt-6 max-w-[56rem]">
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-x-4 pb-3 text-[0.8125rem] text-muted max-sm:hidden">
        <span className="text-right">← money out</span>
        <span className="num w-[10.5rem] text-center">₹0</span>
        <span>money in →</span>
      </div>
      <ul className="space-y-2.5">
        {SURPRISES.map((e, i) => {
          const Icon = e.icon;
          const left = (e.min / SURPRISE_MAX) * 100;
          const width = ((e.max - e.min) / SURPRISE_MAX) * 100;
          const bar = (
            <span className="relative block h-9 max-sm:hidden">
              <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-ink/[0.05]" aria-hidden="true" />
              <span
                className={`absolute inset-y-1 flex items-center rounded-full px-3 text-[0.8125rem] num ${
                  e.out ? 'justify-start bg-loss-soft text-loss' : 'justify-end bg-green-soft text-green-deep'
                }`}
                style={{
                  [e.out ? 'right' : 'left']: `${left}%`,
                  width: `${width}%`,
                  minWidth: '6.5rem',
                  transformOrigin: e.out ? 'right center' : 'left center',
                  animationDelay: `${200 + i * 90}ms`,
                }}
              >
                {e.out ? '−' : '+'}
                {k(e.min)}–{k(e.max)}
              </span>
            </span>
          );
          return (
            <li key={e.title} className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-4 max-sm:flex max-sm:justify-between">
              {e.out ? bar : <span className="max-sm:hidden" />}
              <span className="flex w-[10.5rem] items-center gap-2.5 rounded-full bg-white px-2 py-1.5 shadow-[0_1px_0_rgb(22_24_26/0.04)]">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${e.out ? 'bg-loss-soft text-loss' : 'bg-green-soft text-green-deep'}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-[0.875rem] text-ink">{e.title}</span>
                  {e.note && <span className="block text-[0.6875rem] text-muted">{e.note}</span>}
                </span>
              </span>
              {e.out ? <span className="max-sm:hidden" /> : bar}
              <span className={`num text-[0.9375rem] sm:hidden ${e.out ? 'text-loss' : 'text-green-deep'}`}>
                {e.out ? '−' : '+'}
                {k(e.min)}–{k(e.max)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The month's plan as a picture: everything you have this month split into what you
 * put aside, what you spend and what's left as a cushion. Mirrors the server's own
 * pre-surprise check, so a plan it would refuse shows up here first.
 */
function MonthPlan({ state, savingsPercentage, spendingBudget, loanAmount, repayAmount }) {
  const num = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);
  const salary = num(state.monthlyIncome) || 30000;
  const wallet = num(state.wallet);
  const loan = num(loanAmount);
  const have = wallet + salary + loan;
  const parts = [
    { key: 'save', label: 'Savings', value: Math.round((salary * savingsPercentage) / 100), tone: 'bg-green' },
    { key: 'spend', label: 'Spending', value: num(spendingBudget), tone: 'bg-ink' },
    { key: 'rent', label: 'Rent rise', value: num(state.rentAdjustment), tone: 'bg-loss' },
    { key: 'repay', label: 'Repayment', value: num(repayAmount), tone: 'bg-[#6b2416]' },
  ].filter((p) => p.value > 0);
  const out = parts.reduce((sum, p) => sum + p.value, 0);
  const left = have - out;
  const short = left < 0;
  const scale = Math.max(have, out) || 1;

  return (
    <div aria-live="polite">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[1rem] font-medium text-ink">Where Month {state.month}’s money goes</p>
        <p className="num text-[0.875rem] text-muted">{formatINR(have)} to work with</p>
      </div>

      <div className="mt-4 flex h-12 overflow-hidden rounded-[0.875rem] bg-sunken" role="img" aria-label={`${parts.map((p) => `${p.label} ${formatINR(p.value)}`).join(', ')}; ${short ? `short by ${formatINR(-left)}` : `${formatINR(left)} left`}`}>
        {parts.map((p) => (
          <span
            key={p.key}
            className={`${p.tone} h-full transition-[width] duration-500 ease-[var(--ease-out-expo)] [&+span]:border-l-2 [&+span]:border-white`}
            style={{ width: `${(p.value / scale) * 100}%` }}
          />
        ))}
        {!short && (
          <span
            className="h-full border-l-2 border-white bg-[repeating-linear-gradient(135deg,#c9dcc4_0_6px,#dbe8d6_6px_12px)] transition-[width] duration-500 ease-[var(--ease-out-expo)]"
            style={{ width: `${(left / scale) * 100}%` }}
          />
        )}
      </div>
      {short && (
        <div className="relative mt-1 h-2">
          <span
            className="absolute right-0 top-0 h-full rounded-full bg-loss transition-[width] duration-500"
            style={{ width: `${(-left / scale) * 100}%` }}
          />
        </div>
      )}

      <ul className="num mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[0.875rem]">
        {parts.map((p) => (
          <li key={p.key} className="flex items-center gap-2 text-ink-2">
            <span className={`h-2.5 w-2.5 rounded-full ${p.tone}`} aria-hidden="true" />
            {p.label} <span className="text-ink">{formatINR(p.value)}</span>
          </li>
        ))}
        {!short && (
          <li className="flex items-center gap-2 text-ink-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sage" aria-hidden="true" />
            Cushion <span className="text-green-deep">{formatINR(left)}</span>
          </li>
        )}
      </ul>

      {short ? (
        <p className="mt-3 text-[0.9375rem] text-loss">
          <span className="num">{formatINR(-left)}</span> more than you have. Save or spend less, or take a loan.
        </p>
      ) : left < 3000 ? (
        <p className="mt-3 text-[0.9375rem] text-ink-2">Thin cushion. A surprise bigger than this comes out of savings.</p>
      ) : null}
    </div>
  );
}

export default function PersonalFinancePage() {
  const [runs, setRuns] = useState(() => {
    const cached = peekApiCache('/personal/history');
    return Array.isArray(cached?.runs) ? cached.runs : [];
  });
  const [historyLoading, setHistoryLoading] = useState(() => !peekApiCache('/personal/history'));
  const [historyError, setHistoryError] = useState('');

  const [activeRun, setActiveRun] = useState(null);
  const [viewMode, setViewMode] = useState('intro'); // 'intro' | 'play' | 'results'

  const [starting, setStarting] = useState(false);
  const [resumingRunId, setResumingRunId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  // Monthly decision inputs (sent directly to POST /api/personal/step; zero client calculation)
  const [savingsPercentage, setSavingsPercentage] = useState(20);
  const [spendingBudget, setSpendingBudget] = useState('15000');
  const [loanAmount, setLoanAmount] = useState('0');
  const [repayAmount, setRepayAmount] = useState('0');

  // Unexpected event popup state populated from actual POST /api/personal/step response
  const [latestStepModal, setLatestStepModal] = useState(null);

  const submitLockRef = useRef(false);
  const startLockRef = useRef(false);

  const loadRuns = useCallback(async () => {
    if (!peekApiCache('/personal/history')) setHistoryLoading(true);
    setHistoryError('');
    try {
      const data = await fetchPersonalHistory();
      setRuns(Array.isArray(data?.runs) ? data.runs : []);
    } catch (err) {
      setHistoryError(extractApiError(err, 'We couldn’t load your years. Refresh to try again.'));
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  function resetDecisionInputs() {
    setSavingsPercentage(20);
    setSpendingBudget('15000');
    setLoanAmount('0');
    setRepayAmount('0');
    setActionError('');
  }

  async function handleStartSimulation() {
    if (startLockRef.current || starting) return;
    startLockRef.current = true;
    setStarting(true);
    setActionError('');

    try {
      const started = await startPersonalSimulation();
      const freshRun = {
        runId: started.runId,
        type: 'personal_finance',
        status: started.completed ? 'completed' : 'active',
        completed: Boolean(started.completed),
        durationMonths: started.state?.durationMonths || 12,
        monthsCompleted: started.monthsCompleted ?? 0,
        state: started.state,
        score: started.score,
        grade: started.grade,
        history: [],
        createdAt: started.createdAt,
      };

      setActiveRun(freshRun);
      setLatestStepModal(null);
      resetDecisionInputs();
      setViewMode('play');
      setRuns((prev) => [freshRun, ...prev.filter((r) => r.runId !== freshRun.runId)]);
    } catch (err) {
      setActionError(extractApiError(err, 'We couldn’t start a new year. Try again in a moment.'));
    } finally {
      setStarting(false);
      startLockRef.current = false;
    }
  }

  async function handleOpenRun(runId) {
    if (resumingRunId) return;
    setResumingRunId(runId);
    setActionError('');

    try {
      const data = await fetchPersonalHistory(runId);
      const loadedRun = data?.run;
      if (!loadedRun) {
        throw new Error('Simulation run data was not returned by the server.');
      }
      setActiveRun(loadedRun);
      setLatestStepModal(null);
      resetDecisionInputs();
      setViewMode(loadedRun.completed ? 'results' : 'play');
    } catch (err) {
      setActionError(extractApiError(err, 'We couldn’t open that year. Try again in a moment.'));
    } finally {
      setResumingRunId('');
    }
  }

  async function handleSubmitMonthlyDecisions(event) {
    event.preventDefault();
    if (!activeRun || submitLockRef.current || submitting) return;

    const parsedSpending = parseNonNegativeInput(spendingBudget);
    const parsedLoan = parseNonNegativeInput(loanAmount);
    const parsedRepay = parseNonNegativeInput(repayAmount);

    if (
      !Number.isFinite(savingsPercentage) ||
      !Number.isFinite(parsedSpending) ||
      !Number.isFinite(parsedLoan) ||
      !Number.isFinite(parsedRepay)
    ) {
      setActionError('Please enter valid numbers for all monthly decision fields.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setActionError('');

    try {
      const response = await stepPersonalSimulation({
        runId: activeRun.runId,
        savingsPercentage: Number(savingsPercentage),
        spendingBudget: parsedSpending,
        loanAmount: parsedLoan,
        repayAmount: parsedRepay,
      });

      // Build the new timeline entry strictly from the backend response fields
      const serverEntry = {
        month: response.monthsCompleted,
        decision: response.decision,
        breakdown: response.breakdown,
        event: response.event,
        scoreAfterMonth: response.score,
      };

      const updatedRun = {
        ...activeRun,
        state: response.state,
        score: response.score,
        grade: response.grade,
        monthsCompleted: response.monthsCompleted,
        completed: Boolean(response.completed),
        status: response.completed ? 'completed' : 'active',
        history: [...(activeRun.history || []), serverEntry],
      };

      setActiveRun(updatedRun);
      setRuns((prev) => [
        updatedRun,
        ...prev.filter((item) => item.runId !== updatedRun.runId),
      ]);
      setLoanAmount('0');
      setRepayAmount('0');
      setLatestStepModal(response);
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to submit monthly decisions.'));
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  }

  function handleCloseEventModal() {
    const wasCompleted = Boolean(latestStepModal?.completed || activeRun?.completed);
    setLatestStepModal(null);
    if (wasCompleted) {
      setViewMode('results');
    }
  }

  function handleBackToLobby() {
    setLatestStepModal(null);
    setActionError('');
    setViewMode('intro');
    loadRuns();
  }

  const activeRuns = runs.filter((r) => !r.completed);
  const completedRuns = runs.filter((r) => r.completed);

  // ==========================================
  // VIEW 3: FINAL RESULTS SCREEN
  // ==========================================
  if (viewMode === 'results' && activeRun) {
    return (
      <div className="">
        {actionError && (
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-loss/25 bg-loss-soft p-4 text-[0.8125rem] text-loss">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
            <span>{actionError}</span>
          </div>
        )}
        <FinalResultsView
          run={activeRun}
          onStartNew={handleStartSimulation}
          onBackToLobby={handleBackToLobby}
          starting={starting}
        />
      </div>
    );
  }

  // ==========================================
  // VIEW 2: ACTIVE MONTHLY DECISION SIMULATION
  // ==========================================
  if (viewMode === 'play' && activeRun) {
    const state = activeRun.state || {};
    const lastDecision = (activeRun.history || []).at(-1)?.decision || null;
    const durationMonths = activeRun.durationMonths || state.durationMonths || 12;
    const monthsCompleted = activeRun.monthsCompleted ?? activeRun.history?.length ?? 0;

    const monthsPlayed = activeRun.completed ? durationMonths : Math.max(0, state.month - 1);
    return (
      <div className="space-y-4">
        {/* Run header: the reference's black card */}
        <section className="panel-sage relative isolate overflow-hidden rounded-[1.75rem] p-6 sm:p-8 text-[#20402a]">
          <Silk tone="sage" seed={4} strands={90} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-85" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBackToLobby}
              className="btn btn-sm btn-on-panel"
            >
              <ArrowLeft className="h-4 w-4" />
              All years
            </button>
            <div className="flex items-center gap-3">
              <span className="num text-[0.9375rem]">
                Score <span className="font-medium">{activeRun.score}</span>/100 · {activeRun.grade}
              </span>
              {activeRun.completed && (
                <button
                  type="button"
                  onClick={() => setViewMode('results')}
                  className="btn btn-sm btn-primary"
                >
                  <Trophy className="h-4 w-4" />
                  See results
                </button>
              )}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <div>
              <p className="text-[0.9375rem]">Wallet</p>
              <p className="num mt-2 text-[3rem] font-light leading-none tracking-[-0.04em] sm:text-[3.75rem]">
                <CountINR value={state.wallet} />
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-4">
              {[
                ['Salary', formatINR(state.monthlyIncome), ''],
                ['Savings', formatINR(state.savings), 'text-green-deep'],
                ['Debt', formatINR(state.debt), state.debt > 0 ? 'text-loss' : ''],
              ].map(([k, v, c]) => (
                <div key={k}>
                  <dt className="text-[0.875rem]">{k}</dt>
                  <dd className={`num mt-1 text-[1.375rem] leading-tight ${c}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-8">
            <YearStrip
              history={activeRun.history || []}
              total={durationMonths}
              next={activeRun.completed ? null : state.month}
            />
            <div className="num mt-3 flex justify-between text-[0.875rem]">
              <span>
                {monthsPlayed} of {durationMonths} months played
              </span>
              {state.rentAdjustment > 0 && <span className="text-loss">Rent up {formatINR(state.rentAdjustment)} a month</span>}
            </div>
          </div>
        </section>

        {/* Monthly Decisions Form */}
        <section className="bg-canvas rounded-[1.75rem] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              
              <div>
                <h2 className="text-[1.5rem] font-medium tracking-[-0.02em] text-ink">
                  Your Choices for Month {state.month}
                </h2>
                <p className="text-[0.8125rem] text-muted">
                  Salary in. You decide where it goes.
                </p>
              </div>
            </div>
          </div>

          {actionError && (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-loss/25 bg-loss-soft p-3.5 text-[0.8125rem] text-loss">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
              <span>{actionError}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmitMonthlyDecisions}
            className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start lg:gap-8"
          >
            <div className="space-y-6">
            {lastDecision && (
              <button
                type="button"
                onClick={() => {
                  setSavingsPercentage(lastDecision.savingsPercentage ?? 20);
                  setSpendingBudget(String(lastDecision.spendingBudget ?? 15000));
                  setLoanAmount('0');
                  setRepayAmount('0');
                }}
                disabled={submitting || activeRun.completed}
                className="btn btn-secondary btn-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Same as last month: {lastDecision.savingsPercentage}% saved, {formatINR(lastDecision.spendingBudget)} spent
              </button>
            )}
            {/* Savings rate Slider (0–100%) */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="savingsPercentage"
                  className="text-[0.9375rem] font-medium text-ink"
                >
                  Savings rate
                </label>
                <span className="num rounded-full bg-green-soft px-3 py-1 text-[0.9375rem] font-medium text-green-deep">
                  {savingsPercentage}%
                </span>
              </div>
              <p className="mt-1 text-[0.8125rem] text-muted">
                Share of your salary that goes to savings.
              </p>
              <input
                id="savingsPercentage"
                type="range"
                min={0}
                max={100}
                step={1}
                disabled={submitting || activeRun.completed}
                value={savingsPercentage}
                onChange={(e) => setSavingsPercentage(Number(e.target.value))}
                style={{ '--fill': `${savingsPercentage}%` }}
                className="range mt-4 w-full"
              />
              <div className="mt-2 flex justify-between num text-[0.75rem] text-muted">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>

            {/* Spending Budget, Loan Amount & Loan Repayment Inputs */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="spendingBudget" className="block text-[1rem] font-medium text-ink">
                  Spending budget (₹)
                </label>
                <p className="mt-1 text-[0.875rem] text-muted">
                  Food, travel, phone, fun
                </p>
                <input
                  id="spendingBudget"
                  type="number"
                  min={0}
                  step={100}
                  required
                  disabled={submitting || activeRun.completed}
                  value={spendingBudget}
                  onChange={(e) => setSpendingBudget(e.target.value)}
                  placeholder="15000"
                  className="field num mt-3 text-[1.25rem] tracking-[-0.01em] disabled:opacity-50"
                />
              </div>

              <div>
                <label htmlFor="loanAmount" className="block text-[1rem] font-medium text-ink">
                  Take a loan (₹)
                </label>
                <p className="mt-1 text-[0.875rem] text-muted">
                  2% interest a month
                </p>
                <input
                  id="loanAmount"
                  type="number"
                  min={0}
                  step={500}
                  disabled={submitting || activeRun.completed}
                  value={loanAmount}
                  onChange={(e) => {
                    setLoanAmount(e.target.value);
                    if (Number(e.target.value) > 0) setRepayAmount('0');
                  }}
                  placeholder="0"
                  className="field num mt-3 text-[1.25rem] tracking-[-0.01em] disabled:opacity-50"
                />
              </div>

              <div>
                <label htmlFor="repayAmount" className="block text-[1rem] font-medium text-ink">
                  Repay a loan (₹)
                </label>
                <p className="mt-1 text-[0.875rem] text-muted">
                  Current debt: {formatINR(state.debt)}
                </p>
                <input
                  id="repayAmount"
                  type="number"
                  min={0}
                  step={100}
                  disabled={submitting || activeRun.completed}
                  value={repayAmount}
                  onChange={(e) => {
                    setRepayAmount(e.target.value);
                    if (Number(e.target.value) > 0) setLoanAmount('0');
                  }}
                  placeholder="0"
                  className="field num mt-3 text-[1.25rem] tracking-[-0.01em] disabled:opacity-50"
                />
              </div>
            </div>
            </div>

            <div className="space-y-5 lg:sticky lg:top-6">
            <MonthPlan
              state={state}
              savingsPercentage={savingsPercentage}
              spendingBudget={spendingBudget}
              loanAmount={loanAmount}
              repayAmount={repayAmount}
            />

            <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[0.8125rem] text-muted">
                You can’t undo a month.
              </p>
              <button
                type="submit"
                disabled={submitting || activeRun.completed}
                className="btn btn-primary"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Working out Month {state.month}…
                  </>
                ) : (
                  <>
                    Play Month {state.month}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
            </div>
          </form>
        </section>

        {/* Financial Dashboard Charts (Wallet, Savings, Debt & Expenses) */}
        {(activeRun.history || []).length > 0 && <FinancialCharts history={activeRun.history || []} />}

        {/* Month by month */}
        <MonthTimeline
          durationMonths={durationMonths}
          monthsCompleted={monthsCompleted}
          currentMonth={state.month}
          completed={activeRun.completed}
          history={activeRun.history || []}
        />

        {/* Unexpected Event Popup Modal */}
        <EventModal stepResponse={latestStepModal} onClose={handleCloseEventModal} />
      </div>
    );
  }

  // ==========================================
  // VIEW 1: PERSONAL FINANCE INTRODUCTION & RESUME LOBBY
  // ==========================================
  return (
    <div className="space-y-4">
      {/* Hero: the reference's black card */}
      <section className="panel-sage relative isolate overflow-hidden rounded-[1.75rem] text-[#20402a]">
          <Silk tone="sage" seed={4} strands={90} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-85" />
        <div className="grid grid-cols-1 gap-10 p-6 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:items-end lg:p-10">
          <div>
            <h1 className="max-w-[18ch] text-[2.25rem] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[3rem]">
              <span className="num">₹30,000</span> a Month, for Twelve Months
            </h1>
            <p className="mt-3 max-w-[46ch] text-[1.0625rem] leading-relaxed">Save, spend or borrow at 2% a month. Each month one surprise lands: a bill, a rent rise or a bonus.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {activeRuns.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleOpenRun(activeRuns[0].runId)}
                  disabled={Boolean(resumingRunId)}
                  className="btn btn-primary pr-5"
                >
                  Continue Month {activeRuns[0].state?.month ?? 1}
                  <span className="chip-arrow">
                    {resumingRunId ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleStartSimulation}
                disabled={starting}
                className={activeRuns.length > 0 ? 'btn btn-on-panel' : 'btn btn-primary pr-5'}
              >
                {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : activeRuns.length > 0 ? <Play className="h-4 w-4" /> : null}
                {starting ? 'Starting…' : 'Start a new year'}
                {activeRuns.length === 0 && !starting && (
                  <span className="chip-arrow">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Right: where the current year stands, or what a year adds up to */}
          <div className="lg:pl-10">
            {activeRuns.length > 0 ? (
              <>
                <p className="flex items-baseline justify-between text-[0.9375rem]">
                  <span>Your year so far</span>
                  <span className="num">Month {activeRuns[0].state?.month ?? 1} of {activeRuns[0].durationMonths ?? 12}</span>
                </p>
                <p className="num mt-3 text-[2.5rem] font-light leading-none tracking-[-0.04em]">{formatINR(activeRuns[0].state?.wallet ?? 0)}</p>
                <p className="num mt-2 text-[0.875rem]">
                  in the wallet · {formatINR(activeRuns[0].state?.savings ?? 0)} saved
                  {(activeRuns[0].state?.debt ?? 0) > 0 && <span className="text-[#8a2a16]"> · owes {formatINR(activeRuns[0].state.debt)}</span>}
                </p>
                <div className="mt-5">
                  <YearStrip
                    history={activeRuns[0].history || []}
                    total={activeRuns[0].durationMonths ?? 12}
                    next={activeRuns[0].state?.month ?? 1}
                    size="sm"
                    onLight
                  />
                </div>
              </>
            ) : (
              <>
                <p className="text-[0.9375rem]">Over the whole year</p>
                <p className="num mt-3 text-[2.5rem] font-light leading-none tracking-[-0.04em]">₹3,60,000</p>
                <p className="mt-2 text-[0.875rem]">to save, spend or lose, one month at a time</p>
                <ol className="mt-5 grid h-14 grid-cols-12 items-end gap-1" aria-hidden="true">
                  {Array.from({ length: 12 }, (_, i) => (
                    <li key={i} className="rounded-t-[4px] bg-[#20402a]/70" style={{ height: '100%', animationDelay: `${120 + i * 50}ms` }} />
                  ))}
                </ol>
              </>
            )}
          </div>
        </div>
      </section>

      {/* API Errors */}
      {(actionError || historyError) && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-loss/25 bg-loss-soft p-4 text-[0.8125rem] text-loss">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
          <span>{actionError || historyError}</span>
        </div>
      )}

      {/* Your years + what can happen */}
      <div className="space-y-4">
        <section className="open-section">
          <div className="px-3 pb-2">
            <h2 className="text-[1.25rem] font-medium tracking-[-0.02em]">Your Years</h2>
          </div>
          {historyLoading ? (
            <p className="flex items-center gap-2.5 px-3 py-10 text-[0.9375rem] text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-amber" /> Loading your years…
            </p>
          ) : runs.length === 0 ? (
            <p className="px-3 py-10 text-[0.9375rem] text-muted">No years yet. Start one above and it shows up here.</p>
          ) : (
            <ul>
              {[...activeRuns, ...completedRuns].map((run) => {
                const tone = !run.completed
                  ? 'bg-sunken text-ink'
                  : run.score >= 75
                    ? 'bg-green-soft text-green-deep'
                    : run.score >= 50
                      ? 'bg-amber-soft text-amber-deep'
                      : 'bg-loss-soft text-loss';
                const started = run.createdAt ? new Date(run.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
                return (
                  <li key={run.runId}>
                    <button
                      type="button"
                      onClick={() => handleOpenRun(run.runId)}
                      disabled={Boolean(resumingRunId)}
                      className="group grid w-full grid-cols-[3.25rem_1fr_auto] items-center gap-4 rounded-[1.25rem] p-3 text-left transition-colors hover:bg-sunken md:grid-cols-[3.25rem_14rem_1fr_8rem] md:gap-8"
                    >
                      {run.completed ? (
                        <span className={`num grid h-13 w-13 place-items-center rounded-full text-[1.125rem] font-medium ${tone}`}>{run.grade}</span>
                      ) : (
                        <span className="grid h-13 w-13 place-items-center rounded-full bg-ink text-white" aria-hidden="true">
                          <Play className="h-5 w-5 translate-x-px" />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block text-[1.0625rem] text-ink">Year started {started}</span>
                        <span className="block text-[0.875rem] text-muted">
                          {run.completed ? `Finished · score ${run.score}/100` : `Month ${run.state?.month ?? 1} of 12 is next`}
                        </span>
                      </span>
                      <span className="hidden md:block">
                        <YearStrip
                          history={run.history || []}
                          total={run.durationMonths ?? 12}
                          next={run.completed ? null : run.state?.month ?? 1}
                          size="sm"
                          onLight
                        />
                      </span>
                      <span className="text-right">
                        <span className="num block text-[1.0625rem] text-ink">{formatINR(run.state?.netWorth ?? run.state?.wallet ?? 0)}</span>
                        <span className="block text-[0.8125rem] text-muted">{run.completed ? 'Net worth' : 'Continue'}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="events-heading" className="open-section">
          <div className="px-3">
          <h2 id="events-heading" className="text-[1.25rem] font-medium tracking-[-0.02em]">
            What Can Happen
          </h2>
          <p className="mt-1 text-[0.9375rem] text-muted">One surprise a month. Savings pay first, then it becomes debt at 2%.</p>
          <SurpriseRanges />
          </div>
        </section>
      </div>
    </div>
  );
}
