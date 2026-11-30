import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Banknote,
  Bot,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  HelpCircle,
  Info,
  Lightbulb,
  Loader2,
  Lock,
  Package,
  PiggyBank,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  fetchMentorBusinessRunContext,
  fetchMentorBusinessRuns,
  fetchMentorRunContext,
  fetchMentorRuns,
  requestMentorAdvisory,
} from '../lib/api';
import { formatDateTime, formatINR, getEventMeta } from '../components/personal/formatters';
import { getBusinessChoice } from '../components/business/businessMeta';
import AdvisoryCard from '../components/mentor/AdvisoryCard';

function extractApiError(err, fallback) {
  return err?.response?.data?.error || err?.message || fallback;
}

function MentorActionBar({
  aiConfigured,
  fallbackMessage,
  loading,
  disabled,
  buttonLabel,
  hasAdvisory,
  onTrigger,
}) {
  if (!aiConfigured) {
    return (
      <div className="rounded-2xl border border-amber-400/25 bg-amber-500/[0.07] p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/15 text-amber-200">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-200">
                Groq AI Mentor Not Configured
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {fallbackMessage ||
                  'AI Mentor is currently in read-only fallback mode. Configure GROQ_API_KEY on the backend server to enable live AI analysis.'}
              </p>
            </div>
          </div>
          {onTrigger && (
            <button
              type="button"
              onClick={onTrigger}
              disabled={loading || disabled}
              className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-amber-400/30 bg-amber-400/15 px-4 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/25 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Check Status
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#070c18]/70 px-4 py-3.5">
      <p className="text-xs text-slate-300">
        {hasAdvisory
          ? 'Generated from your verified Firestore simulation records (read-only).'
          : 'Click to run real-time Groq AI analysis on your verified Firestore data.'}
      </p>
      <button
        type="button"
        onClick={onTrigger}
        disabled={loading || disabled}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Analysing with Groq AI...
          </>
        ) : (
          <>
            <Sparkles className="h-3.5 w-3.5" />
            {hasAdvisory ? `Regenerate ${buttonLabel}` : buttonLabel}
          </>
        )}
      </button>
    </div>
  );
}

export default function AiMentorPage() {
  const [activeTab, setActiveTab] = useState('personal'); // 'personal' | 'business'
  const [aiStatus, setAiStatus] = useState(null);

  // Personal Finance runs
  const [runs, setRuns] = useState([]);
  const [runsLoading, setRunsLoading] = useState(true);
  const [runsError, setRunsError] = useState('');
  const [selectedRunId, setSelectedRunId] = useState('');
  const [runContext, setRunContext] = useState(null);
  const [contextLoading, setContextLoading] = useState(false);
  const [contextError, setContextError] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(null);

  // Business Simulation runs
  const [businessRuns, setBusinessRuns] = useState([]);
  const [businessRunsLoading, setBusinessRunsLoading] = useState(true);
  const [businessRunsError, setBusinessRunsError] = useState('');
  const [selectedBusinessRunId, setSelectedBusinessRunId] = useState('');
  const [businessRunContext, setBusinessRunContext] = useState(null);
  const [businessContextLoading, setBusinessContextLoading] = useState(false);
  const [businessContextError, setBusinessContextError] = useState('');

  // Per-section AI request states
  const [sectionLoading, setSectionLoading] = useState({});
  const [sectionResponses, setSectionResponses] = useState({});
  const [sectionErrors, setSectionErrors] = useState({});

  const loadRunContext = useCallback(async (runId) => {
    if (!runId) {
      setRunContext(null);
      setSelectedMonth(null);
      return;
    }

    setContextLoading(true);
    setContextError('');
    setSectionResponses((prev) => ({
      business_mentor: prev.business_mentor,
    }));
    setSectionErrors((prev) => ({
      business_mentor: prev.business_mentor,
    }));

    try {
      const data = await fetchMentorRunContext(runId);
      setRunContext(data);
      if (data?.aiStatus) setAiStatus(data.aiStatus);

      const months = data?.sections?.explainDecisions?.availableMonths || [];
      setSelectedMonth(months.length > 0 ? months[months.length - 1] : null);
    } catch (err) {
      setContextError(extractApiError(err, 'Unable to load simulation run context.'));
      setRunContext(null);
    } finally {
      setContextLoading(false);
    }
  }, []);

  const loadBusinessRunContext = useCallback(async (runId) => {
    if (!runId) {
      setBusinessRunContext(null);
      return;
    }

    setBusinessContextLoading(true);
    setBusinessContextError('');
    setSectionResponses((prev) => {
      const next = { ...prev };
      delete next.business_mentor;
      return next;
    });
    setSectionErrors((prev) => ({ ...prev, business_mentor: '' }));

    try {
      const data = await fetchMentorBusinessRunContext(runId);
      setBusinessRunContext(data);
      if (data?.aiStatus) setAiStatus(data.aiStatus);
    } catch (err) {
      setBusinessContextError(extractApiError(err, 'Unable to load business run context.'));
      setBusinessRunContext(null);
    } finally {
      setBusinessContextLoading(false);
    }
  }, []);

  const loadPersonalRuns = useCallback(async () => {
    setRunsLoading(true);
    setRunsError('');
    try {
      const data = await fetchMentorRuns();
      const loadedRuns = Array.isArray(data?.runs) ? data.runs : [];
      setRuns(loadedRuns);
      if (data?.aiStatus) setAiStatus(data.aiStatus);

      if (loadedRuns.length > 0) {
        const preferred = loadedRuns.find((r) => r.completed) || loadedRuns[0];
        setSelectedRunId(preferred.runId);
        await loadRunContext(preferred.runId);
      } else {
        setSelectedRunId('');
        setRunContext(null);
      }
    } catch (err) {
      setRunsError(extractApiError(err, 'Unable to load your Personal Finance history.'));
    } finally {
      setRunsLoading(false);
    }
  }, [loadRunContext]);

  const loadBusinessRuns = useCallback(async () => {
    setBusinessRunsLoading(true);
    setBusinessRunsError('');
    try {
      const data = await fetchMentorBusinessRuns();
      const loaded = Array.isArray(data?.runs) ? data.runs : [];
      setBusinessRuns(loaded);
      if (data?.aiStatus) setAiStatus(data.aiStatus);

      if (loaded.length > 0) {
        const preferred = loaded.find((r) => r.completed) || loaded[0];
        setSelectedBusinessRunId(preferred.runId);
        await loadBusinessRunContext(preferred.runId);
      } else {
        setSelectedBusinessRunId('');
        setBusinessRunContext(null);
      }
    } catch (err) {
      setBusinessRunsError(extractApiError(err, 'Unable to load your Business Simulation history.'));
    } finally {
      setBusinessRunsLoading(false);
    }
  }, [loadBusinessRunContext]);

  useEffect(() => {
    loadPersonalRuns();
    loadBusinessRuns();
  }, [loadPersonalRuns, loadBusinessRuns]);

  function handleSelectRun(nextRunId) {
    setSelectedRunId(nextRunId);
    loadRunContext(nextRunId);
  }

  function handleSelectBusinessRun(nextRunId) {
    setSelectedBusinessRunId(nextRunId);
    loadBusinessRunContext(nextRunId);
  }

  async function handleRequestSection(section, { month = null } = {}) {
    if (sectionLoading[section]) return;

    setSectionLoading((prev) => ({ ...prev, [section]: true }));
    setSectionErrors((prev) => ({ ...prev, [section]: '' }));

    try {
      const payload =
        section === 'business_mentor'
          ? { section, businessRunId: selectedBusinessRunId || null }
          : { section, runId: selectedRunId || null, month };

      const res = await requestMentorAdvisory(payload);
      setSectionResponses((prev) => ({ ...prev, [section]: res }));
      if (res?.aiStatus) setAiStatus(res.aiStatus);
    } catch (err) {
      setSectionErrors((prev) => ({
        ...prev,
        [section]: extractApiError(err, 'Unable to generate AI Mentor response.'),
      }));
    } finally {
      setSectionLoading((prev) => ({ ...prev, [section]: false }));
    }
  }

  const aiConfigured = Boolean(aiStatus?.configured);
  const fallbackMessage =
    aiStatus?.message ||
    'AI Mentor is currently unavailable because GROQ_API_KEY is not configured on the server.';

  const activeRun = runContext?.run || null;
  const sections = runContext?.sections || null;
  const history = Array.isArray(activeRun?.history) ? activeRun.history : [];
  const selectedMonthEntry =
    selectedMonth !== null
      ? history.find((entry) => entry.month === selectedMonth) || null
      : null;

  const activeBusinessRun = businessRunContext?.run || null;
  const activeBusinessMeta = activeBusinessRun
    ? getBusinessChoice(activeBusinessRun.businessType)
    : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header Banner */}
      <section className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/15 blur-[100px]" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-400/12 px-3 py-1 text-xs font-semibold text-indigo-200">
                <Bot className="h-3.5 w-3.5" />
                AI Financial Mentor
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Lock className="h-3 w-3" />
                Strictly Read-Only
              </span>
            </div>

            <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              MoneyVerse AI Mentor
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Get personalized Indian Rupee (₹) analysis, mistake detection, plain-language decision
              explanations, financial challenges, and business recommendations powered by Groq AI
              over your verified Firestore simulation data.
            </p>
          </div>

          <div
            className={`rounded-2xl border p-4 lg:max-w-xs ${
              aiConfigured
                ? 'border-emerald-400/30 bg-emerald-400/10'
                : 'border-amber-400/25 bg-amber-400/10'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {aiConfigured ? (
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              )}
              <div className="text-xs">
                <p
                  className={`font-semibold ${
                    aiConfigured ? 'text-emerald-100' : 'text-amber-100'
                  }`}
                >
                  {aiConfigured ? `Connected: ${aiStatus.provider}` : 'Fallback Mode (Unconfigured)'}
                </p>
                <p
                  className={`mt-1 leading-relaxed ${
                    aiConfigured ? 'text-emerald-200/90' : 'text-amber-200/90'
                  }`}
                >
                  {aiConfigured
                    ? 'Live Groq AI analysis is active. Your wallet, savings, debt, and scores remain read-only.'
                    : fallbackMessage}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mode Tabs: Personal Finance Mentor (5 Sections) | Business Mentor (Section 6) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-white/10 bg-[#080d1a] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('personal')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'personal'
                ? 'bg-emerald-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            Personal Finance Mentor ({runs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('business')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'business'
                ? 'bg-emerald-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            Business Mentor ({businessRuns.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            loadPersonalRuns();
            loadBusinessRuns();
          }}
          disabled={runsLoading || businessRunsLoading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${runsLoading || businessRunsLoading ? 'animate-spin' : ''}`}
          />
          Refresh Runs
        </button>
      </div>

      {/* ================================================================ */}
      {/* TAB 1: PERSONAL FINANCE MENTOR (5 SECTIONS)                      */}
      {/* ================================================================ */}
      {activeTab === 'personal' ? (
        <>
          {/* Personal Finance Run Selector */}
          <section className="glass-panel rounded-3xl p-5 sm:p-6">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Select a Personal Finance Simulation Run
              </h2>
              <p className="text-xs text-slate-400">
                Loaded read-only from Firestore for your authenticated account.
              </p>
            </div>

            {runsError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{runsError}</span>
              </div>
            )}

            {runsLoading ? (
              <div className="mt-5 flex items-center justify-center py-6 text-sm text-slate-400">
                <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-emerald-400" />
                Loading Personal Finance runs...
              </div>
            ) : runs.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-white/12 bg-white/[0.02] p-6 text-center">
                <Compass className="mx-auto h-7 w-7 text-slate-500" />
                <p className="mt-2.5 text-sm font-semibold text-slate-200">
                  No Personal Finance simulations found yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Start a Personal Finance simulation to unlock run-specific AI insights, or generate
                  beginner Financial Challenges below.
                </p>
                <Link
                  to="/dashboard/personal-finance"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  Go to Personal Finance Simulation
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {runs.map((run) => {
                  const isSelected = run.runId === selectedRunId;
                  return (
                    <button
                      key={run.runId}
                      type="button"
                      onClick={() => handleSelectRun(run.runId)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-emerald-400/50 bg-emerald-400/10 shadow-sm'
                          : 'border-white/10 bg-[#070c18]/80 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                            run.completed
                              ? 'border-emerald-400/30 bg-emerald-400/15 text-emerald-200'
                              : 'border-sky-400/30 bg-sky-400/15 text-sky-200'
                          }`}
                        >
                          {run.completed ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Completed
                            </>
                          ) : (
                            <>
                              <Calendar className="h-3 w-3" />
                              Month {run.state?.month}/{run.durationMonths}
                            </>
                          )}
                        </span>
                        <span className="font-mono text-xs font-bold text-white">
                          {run.score ?? '—'}/100 ({run.grade || '—'})
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                        <span>Net Worth</span>
                        <span className="font-mono font-semibold text-white">
                          {formatINR(run.state?.netWorth)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        Updated {formatDateTime(run.updatedAt || run.createdAt)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {contextError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{contextError}</span>
            </div>
          )}

          {contextLoading ? (
            <div className="glass-panel flex items-center justify-center rounded-3xl py-12 text-sm text-slate-400">
              <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-emerald-400" />
              Loading verified run details from Firestore...
            </div>
          ) : (
            <div className="space-y-6">
              {/* 1. Financial Performance Analysis */}
              <section className="glass-panel rounded-3xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <TrendingUp className="h-5 w-5 text-emerald-300" />
                    <div>
                      <h2 className="font-display text-lg font-bold text-white">
                        1. Financial Performance Analysis
                      </h2>
                      <p className="text-xs text-slate-400">
                        AI evaluation of your savings, spending, debt, strengths, and weaknesses.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-slate-300">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    Read-Only Data
                  </span>
                </div>

                {activeRun ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Wallet</span>
                        <Wallet className="h-3.5 w-3.5 text-sky-300" />
                      </div>
                      <p className="mt-1.5 font-mono text-lg font-bold text-white">
                        {formatINR(activeRun.state?.wallet)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Savings</span>
                        <PiggyBank className="h-3.5 w-3.5 text-emerald-300" />
                      </div>
                      <p className="mt-1.5 font-mono text-lg font-bold text-emerald-300">
                        {formatINR(activeRun.state?.savings)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Debt</span>
                        <CreditCard className="h-3.5 w-3.5 text-rose-300" />
                      </div>
                      <p className="mt-1.5 font-mono text-lg font-bold text-rose-300">
                        {formatINR(activeRun.state?.debt)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                      <span className="text-[11px] text-slate-400">Net Worth</span>
                      <p className="mt-1.5 font-mono text-lg font-bold text-white">
                        {formatINR(activeRun.state?.netWorth)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                      <span className="text-[11px] text-slate-400">Health Score</span>
                      <p className="mt-1.5 font-mono text-lg font-bold text-sky-300">
                        {activeRun.score}/100 ({activeRun.grade})
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Select or start a Personal Finance simulation run to run performance analysis.
                  </p>
                )}

                {sectionErrors.performance_analysis && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{sectionErrors.performance_analysis}</span>
                  </div>
                )}

                <MentorActionBar
                  aiConfigured={aiConfigured}
                  fallbackMessage={sectionResponses.performance_analysis?.message || fallbackMessage}
                  loading={Boolean(sectionLoading.performance_analysis)}
                  disabled={!activeRun}
                  buttonLabel="Performance Analysis"
                  hasAdvisory={Boolean(sectionResponses.performance_analysis?.advisory)}
                  onTrigger={
                    activeRun ? () => handleRequestSection('performance_analysis') : undefined
                  }
                />

                <AdvisoryCard
                  section="performance_analysis"
                  advisory={sectionResponses.performance_analysis?.advisory}
                />
              </section>

              {/* 2. Financial Mistake Detection */}
              <section className="glass-panel rounded-3xl p-6 space-y-5">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-amber-300" />
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      2. Financial Mistake Detection
                    </h2>
                    <p className="text-xs text-slate-400">
                      Identifies risky spending, unnecessary debt, and low-savings decisions from
                      your simulation history.
                    </p>
                  </div>
                </div>

                {activeRun && (
                  <div>
                    {sections?.mistakeDetection?.recordedRiskFlags?.length > 0 ? (
                      <div className="space-y-2">
                        {sections.mistakeDetection.recordedRiskFlags.map((flag) => (
                          <div
                            key={flag.month}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-2.5 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 font-mono font-bold text-amber-200">
                                M{flag.month}
                              </span>
                              <span className="text-slate-200">
                                {flag.eventTitle || 'Recorded Month'}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-3 font-mono text-[11px]">
                              {flag.interestAccrued > 0 && (
                                <span className="text-amber-300">
                                  Interest: {formatINR(flag.interestAccrued)}
                                </span>
                              )}
                              {flag.savingsUsedForEmergency > 0 && (
                                <span className="text-orange-300">
                                  Savings Used: {formatINR(flag.savingsUsedForEmergency)}
                                </span>
                              )}
                              {flag.emergencyDebtAdded > 0 && (
                                <span className="text-rose-300">
                                  Emergency Debt: {formatINR(flag.emergencyDebtAdded)}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-white/8 bg-[#070c18]/70 px-4 py-3 text-xs text-slate-400">
                        No interest charges or emergency shortfalls were triggered in this run.
                      </div>
                    )}
                  </div>
                )}

                {sectionErrors.mistake_detection && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{sectionErrors.mistake_detection}</span>
                  </div>
                )}

                <MentorActionBar
                  aiConfigured={aiConfigured}
                  fallbackMessage={sectionResponses.mistake_detection?.message || fallbackMessage}
                  loading={Boolean(sectionLoading.mistake_detection)}
                  disabled={!activeRun}
                  buttonLabel="Detect Mistakes"
                  hasAdvisory={Boolean(sectionResponses.mistake_detection?.advisory)}
                  onTrigger={
                    activeRun ? () => handleRequestSection('mistake_detection') : undefined
                  }
                />

                <AdvisoryCard
                  section="mistake_detection"
                  advisory={sectionResponses.mistake_detection?.advisory}
                />
              </section>

              {/* 3. Personalised Financial Advice */}
              <section className="glass-panel rounded-3xl p-6 space-y-5">
                <div className="flex items-center gap-2.5">
                  <Lightbulb className="h-5 w-5 text-sky-300" />
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      3. Personalised Financial Advice
                    </h2>
                    <p className="text-xs text-slate-400">
                      Actionable INR recommendations tailored to your actual simulation habits.
                    </p>
                  </div>
                </div>

                {sectionErrors.personalized_advice && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{sectionErrors.personalized_advice}</span>
                  </div>
                )}

                <MentorActionBar
                  aiConfigured={aiConfigured}
                  fallbackMessage={sectionResponses.personalized_advice?.message || fallbackMessage}
                  loading={Boolean(sectionLoading.personalized_advice)}
                  disabled={!activeRun}
                  buttonLabel="Personalised Advice"
                  hasAdvisory={Boolean(sectionResponses.personalized_advice?.advisory)}
                  onTrigger={
                    activeRun ? () => handleRequestSection('personalized_advice') : undefined
                  }
                />

                <AdvisoryCard
                  section="personalized_advice"
                  advisory={sectionResponses.personalized_advice?.advisory}
                />
              </section>

              {/* 4. Explain My Decisions */}
              <section className="glass-panel rounded-3xl p-6 space-y-5">
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="h-5 w-5 text-emerald-300" />
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      4. Explain My Decisions
                    </h2>
                    <p className="text-xs text-slate-400">
                      Pick any completed month to see plain-language cause-and-effect explanations.
                    </p>
                  </div>
                </div>

                {activeRun && history.length > 0 ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {history.map((entry) => (
                        <button
                          key={entry.month}
                          type="button"
                          onClick={() => {
                            setSelectedMonth(entry.month);
                            setSectionResponses((prev) => {
                              const next = { ...prev };
                              delete next.explain_decisions;
                              return next;
                            });
                          }}
                          className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                            selectedMonth === entry.month
                              ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                              : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                          }`}
                        >
                          Month {entry.month}
                        </button>
                      ))}
                    </div>

                    {selectedMonthEntry && (
                      <div className="rounded-2xl border border-white/10 bg-[#070c18]/85 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-white">
                              Month {selectedMonthEntry.month}:{' '}
                              {selectedMonthEntry.event?.title || 'Recorded Step'}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              {selectedMonthEntry.event?.description}
                            </p>
                          </div>
                          {selectedMonthEntry.event && (
                            <span
                              className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
                                getEventMeta(selectedMonthEntry.event.type).badgeClass
                              }`}
                            >
                              {selectedMonthEntry.event.impactType === 'income' ? '+' : '-'}
                              {formatINR(selectedMonthEntry.event.amount)}
                            </span>
                          )}
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/8 pt-3 text-xs sm:grid-cols-4">
                          <div>
                            <span className="block text-[11px] text-slate-500">Savings Chosen</span>
                            <span className="font-mono font-semibold text-emerald-300">
                              {selectedMonthEntry.decision?.savingsPercentage}% (
                              {formatINR(selectedMonthEntry.breakdown?.savingsDeposit)})
                            </span>
                          </div>
                          <div>
                            <span className="block text-[11px] text-slate-500">Spending Budget</span>
                            <span className="font-mono font-semibold text-white">
                              {formatINR(selectedMonthEntry.breakdown?.spendingBudget)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[11px] text-slate-500">Loan / Repay</span>
                            <span className="font-mono font-semibold text-slate-200">
                              +{formatINR(selectedMonthEntry.breakdown?.loanAmount)} / -
                              {formatINR(selectedMonthEntry.breakdown?.repayAmount)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[11px] text-slate-500">Score After</span>
                            <span className="font-mono font-semibold text-sky-300">
                              {selectedMonthEntry.scoreAfterMonth}/100
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Complete at least one month in Personal Finance to explain monthly decisions.
                  </p>
                )}

                {sectionErrors.explain_decisions && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{sectionErrors.explain_decisions}</span>
                  </div>
                )}

                <MentorActionBar
                  aiConfigured={aiConfigured}
                  fallbackMessage={sectionResponses.explain_decisions?.message || fallbackMessage}
                  loading={Boolean(sectionLoading.explain_decisions)}
                  disabled={!activeRun || !selectedMonth}
                  buttonLabel={selectedMonth ? `Explain Month ${selectedMonth}` : 'Explain Decision'}
                  hasAdvisory={Boolean(sectionResponses.explain_decisions?.advisory)}
                  onTrigger={
                    activeRun && selectedMonth
                      ? () => handleRequestSection('explain_decisions', { month: selectedMonth })
                      : undefined
                  }
                />

                <AdvisoryCard
                  section="explain_decisions"
                  advisory={sectionResponses.explain_decisions?.advisory}
                />
              </section>

              {/* 5. Financial Challenges */}
              <section className="glass-panel rounded-3xl p-6 space-y-5">
                <div className="flex items-center gap-2.5">
                  <Target className="h-5 w-5 text-indigo-300" />
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      5. Financial Challenges
                    </h2>
                    <p className="text-xs text-slate-400">
                      Personalized financial learning challenges tailored to your simulation history
                      — purely educational and never modifying balances.
                    </p>
                  </div>
                </div>

                {sectionErrors.financial_challenges && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{sectionErrors.financial_challenges}</span>
                  </div>
                )}

                <MentorActionBar
                  aiConfigured={aiConfigured}
                  fallbackMessage={sectionResponses.financial_challenges?.message || fallbackMessage}
                  loading={Boolean(sectionLoading.financial_challenges)}
                  disabled={false}
                  buttonLabel="Generate Challenges"
                  hasAdvisory={Boolean(sectionResponses.financial_challenges?.advisory)}
                  onTrigger={() => handleRequestSection('financial_challenges')}
                />

                <AdvisoryCard
                  section="financial_challenges"
                  advisory={sectionResponses.financial_challenges?.advisory}
                />
              </section>
            </div>
          )}
        </>
      ) : (
        /* ================================================================ */
        /* TAB 2: BUSINESS MENTOR (SECTION 6)                               */
        /* ================================================================ */
        <div className="space-y-6">
          <section className="glass-panel rounded-3xl p-5 sm:p-6">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Select a Business Simulation Run
              </h2>
              <p className="text-xs text-slate-400">
                Evaluate inventory, pricing, marketing, expenses, and profitability across your
                Café, Bakery, or Clothing Store runs.
              </p>
            </div>

            {businessRunsError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{businessRunsError}</span>
              </div>
            )}

            {businessRunsLoading ? (
              <div className="mt-5 flex items-center justify-center py-6 text-sm text-slate-400">
                <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-emerald-400" />
                Loading Business Simulation runs...
              </div>
            ) : businessRuns.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-white/12 bg-white/[0.02] p-6 text-center">
                <Briefcase className="mx-auto h-7 w-7 text-slate-500" />
                <p className="mt-2.5 text-sm font-semibold text-slate-200">
                  No Business Simulations found yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Launch a Café, Bakery, or Clothing Store run first so Business Mentor can analyse
                  your weekly operations.
                </p>
                <Link
                  to="/dashboard/business-simulation"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  Go to Business Simulation
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {businessRuns.map((run) => {
                  const isSelected = run.runId === selectedBusinessRunId;
                  const meta = getBusinessChoice(run.businessType);
                  const BizIcon = meta.icon;
                  return (
                    <button
                      key={run.runId}
                      type="button"
                      onClick={() => handleSelectBusinessRun(run.runId)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-emerald-400/50 bg-emerald-400/10 shadow-sm'
                          : 'border-white/10 bg-[#070c18]/80 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                          <BizIcon className="h-3.5 w-3.5 text-emerald-300" />
                          {run.businessName || meta.name}
                        </span>
                        <span className="font-mono text-xs font-bold text-emerald-300">
                          {run.score ?? '—'}/100 ({run.grade || '—'})
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                        <span>
                          {run.completed
                            ? 'Completed (12/12 wks)'
                            : `Week ${run.state?.week}/${run.durationWeeks}`}
                        </span>
                        <span className="font-mono font-semibold text-white">
                          {formatINR(run.state?.remainingCash)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        Updated {formatDateTime(run.updatedAt || run.createdAt)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {businessContextError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{businessContextError}</span>
            </div>
          )}

          {businessContextLoading ? (
            <div className="glass-panel flex items-center justify-center rounded-3xl py-12 text-sm text-slate-400">
              <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-emerald-400" />
              Loading verified business run from Firestore...
            </div>
          ) : (
            <section className="glass-panel rounded-3xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Briefcase className="h-5 w-5 text-indigo-300" />
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      Business Mentor Analysis
                      {activeBusinessRun
                        ? ` · ${activeBusinessRun.businessName || activeBusinessMeta?.name}`
                        : ''}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Evaluates inventory, pricing, marketing ROI, expenses, and profitability with
                      actionable recommendations.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-slate-300">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Read-Only Data
                </span>
              </div>

              {activeBusinessRun && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Cash</span>
                      <Wallet className="h-3.5 w-3.5 text-sky-300" />
                    </div>
                    <p className="mt-1.5 font-mono text-lg font-bold text-white">
                      {formatINR(activeBusinessRun.state?.remainingCash)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Inventory</span>
                      <Package className="h-3.5 w-3.5 text-indigo-300" />
                    </div>
                    <p className="mt-1.5 font-mono text-lg font-bold text-white">
                      {activeBusinessRun.state?.inventory ?? 0} units
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Revenue</span>
                      <Banknote className="h-3.5 w-3.5 text-emerald-300" />
                    </div>
                    <p className="mt-1.5 font-mono text-lg font-bold text-emerald-300">
                      {formatINR(activeBusinessRun.state?.totalRevenue)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                    <span className="text-[11px] text-slate-400">Profit / Loss</span>
                    <p
                      className={`mt-1.5 font-mono text-lg font-bold ${
                        (activeBusinessRun.state?.totalProfit ?? 0) >= 0
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {formatINR(activeBusinessRun.state?.totalProfit)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-[#070c18]/80 p-3.5">
                    <span className="text-[11px] text-slate-400">Score</span>
                    <p className="mt-1.5 font-mono text-lg font-bold text-sky-300">
                      {activeBusinessRun.score}/100 ({activeBusinessRun.grade})
                    </p>
                  </div>
                </div>
              )}

              {sectionErrors.business_mentor && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{sectionErrors.business_mentor}</span>
                </div>
              )}

              <MentorActionBar
                aiConfigured={aiConfigured}
                fallbackMessage={sectionResponses.business_mentor?.message || fallbackMessage}
                loading={Boolean(sectionLoading.business_mentor)}
                disabled={!activeBusinessRun}
                buttonLabel="Analyse Business Run"
                hasAdvisory={Boolean(sectionResponses.business_mentor?.advisory)}
                onTrigger={
                  activeBusinessRun ? () => handleRequestSection('business_mentor') : undefined
                }
              />

              <AdvisoryCard
                section="business_mentor"
                advisory={sectionResponses.business_mentor?.advisory}
              />
            </section>
          )}
        </div>
      )}
    </div>
  );
}
