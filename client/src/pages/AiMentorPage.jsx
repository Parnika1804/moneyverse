import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Silk from '../components/Silk';
import { AlertCircle, ArrowRight, Briefcase, Loader2, Wallet } from 'lucide-react';
import {
  fetchMentorBusinessRunContext,
  fetchMentorBusinessRuns,
  fetchMentorRunContext,
  fetchMentorRuns,
  requestMentorAdvisory,
} from '../lib/api';
import { formatINR, getEventMeta, sentence } from '../components/personal/formatters';
import { getBusinessChoice, getBusinessEventMeta } from '../components/business/businessMeta';
import AdvisoryCard from '../components/mentor/AdvisoryCard';
import Skyline from '../components/Skyline';

function extractApiError(err, fallback) {
  return err?.response?.data?.error || err?.message || fallback;
}

function ErrorNote({ children }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-[1.125rem] bg-loss-soft px-4 py-3 text-[0.9375rem] text-loss">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

/** One question the student can ask, set as a line of large type. */
function QuestionButton({ children, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex w-full items-center justify-between gap-6 rounded-[1rem] py-3 text-left text-[1.375rem] leading-snug tracking-[-0.015em] text-ink transition-colors duration-200 hover:text-green-deep disabled:cursor-not-allowed disabled:opacity-45 sm:text-[1.625rem]"
    >
      <span className="underline decoration-transparent decoration-2 underline-offset-[0.3em] transition-[text-decoration-color] duration-200 group-hover:decoration-current">
        {children}
      </span>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-ink transition-[background-color,color,transform] duration-200 group-hover:translate-x-1 group-hover:bg-ink group-hover:text-white">
        <ArrowRight className="h-4 w-4" />
      </span>
    </button>
  );
}

/** An asked question and its answer, set for reading. */
function Exchange({ question, loading, error, section, advisory }) {
  return (
    <article className="rise-in grid gap-4 lg:grid-cols-[16rem_1fr] lg:gap-10">
      <h3 className="text-[1.25rem] font-medium leading-snug tracking-[-0.02em] text-ink">{question}</h3>
      <div className="min-w-0">
        {loading ? (
          <p className="flex items-center gap-2.5 py-3 text-[1rem] text-ink-2">
            <Loader2 className="h-4 w-4 animate-spin text-green" />
            Reading your numbers…
          </p>
        ) : error ? (
          <ErrorNote>{error}</ErrorNote>
        ) : (
          <AdvisoryCard section={section} advisory={advisory} />
        )}
      </div>
    </article>
  );
}

const PERSONAL_QUESTIONS = [
  { section: 'performance_analysis', ask: 'How did my year go?' },
  { section: 'mistake_detection', ask: 'Where did it cost me?' },
  { section: 'personalized_advice', ask: 'What should I change next time?' },
  { section: 'explain_decisions', ask: null },
  { section: 'financial_challenges', ask: 'What should I try next year?' },
];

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
      setContextError(extractApiError(err, 'We couldn’t open this year. Refresh to try again.'));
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
      setBusinessContextError(extractApiError(err, 'We couldn’t open this shop. Refresh to try again.'));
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
      setRunsError(extractApiError(err, 'We couldn’t load your years. Refresh to try again.'));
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
      setBusinessRunsError(extractApiError(err, 'We couldn’t load your shops. Refresh to try again.'));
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
        [section]: extractApiError(err, 'The mentor didn’t answer. Try again in a moment.'),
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

  // The thread: questions in the order they were asked.
  const [asked, setAsked] = useState([]);
  const [askedMonth, setAskedMonth] = useState(null);
  useEffect(() => {
    setAsked([]);
    setAskedMonth(null);
  }, [selectedRunId]);

  function ask(section, opts) {
    setAsked((prev) => [...prev.filter((s) => s !== section), section]);
    if (section === 'explain_decisions') setAskedMonth(opts?.month ?? null);
    handleRequestSection(section, opts);
  }

  const personal = activeTab === 'personal';
  const pickRuns = personal ? runs : businessRuns;
  const pickedId = personal ? selectedRunId : selectedBusinessRunId;
  const listLoading = personal ? runsLoading : businessRunsLoading;
  const listError = personal ? runsError : businessRunsError;
  const ctxLoading = personal ? contextLoading : businessContextLoading;
  const ctxError = personal ? contextError : businessContextError;
  const run = personal ? activeRun : activeBusinessRun;

  const points = personal
    ? history.map((m) => {
        const meta = m.event ? getEventMeta(m.event.type) : null;
        return {
          n: m.month,
          value: m.breakdown?.netWorth ?? 0,
          icon: meta?.icon,
          good: m.event ? m.event.impactType === 'income' : true,
          label: m.event ? sentence(m.event.title) : 'quiet month',
        };
      })
    : (activeBusinessRun?.history || []).reduce((acc, w) => {
        const meta = w.event ? getBusinessEventMeta(w.event.type) : null;
        const profit = w.breakdown?.profit ?? 0;
        return [
          ...acc,
          {
            n: w.week,
            value: (acc.at(-1)?.value ?? 0) + profit,
            icon: meta?.icon,
            good: profit >= 0,
            label: `${profit >= 0 ? 'profit' : 'loss'} ${formatINR(Math.abs(profit))}${w.event ? `, ${sentence(w.event.title)}` : ''}`,
          },
        ];
      }, []);

  const interest = history.reduce((sum, m) => sum + (m.breakdown?.interestAccrued || 0), 0);
  const interestMonths = history.filter((m) => (m.breakdown?.interestAccrued || 0) > 0).length;
  const monthEvent = selectedMonthEntry?.event;
  const monthMeta = monthEvent ? getEventMeta(monthEvent.type) : null;
  const MonthIcon = monthMeta?.icon;

  const thread = personal
    ? asked.map((section) => ({
        section,
        question:
          section === 'explain_decisions'
            ? `Why did Month ${askedMonth} go that way?`
            : PERSONAL_QUESTIONS.find((q) => q.section === section)?.ask,
      }))
    : sectionResponses.business_mentor || sectionLoading.business_mentor || sectionErrors.business_mentor
      ? [{ section: 'business_mentor', question: `How did my ${(activeBusinessRun?.businessName || 'shop').toLowerCase()} do?` }]
      : [];

  const openQuestions = personal
    ? PERSONAL_QUESTIONS.filter((q) =>
        q.section === 'explain_decisions' ? selectedMonth != null && (!asked.includes(q.section) || askedMonth !== selectedMonth) : !asked.includes(q.section),
      ).map((q) => ({
        ...q,
        ask: q.section === 'explain_decisions' ? `Why did Month ${selectedMonth} go that way?` : q.ask,
        onAsk: () => ask(q.section, q.section === 'explain_decisions' ? { month: selectedMonth } : undefined),
      }))
    : thread.length
      ? []
      : [{ section: 'business_mentor', ask: `How did my ${(activeBusinessRun?.businessName || 'shop').toLowerCase()} do?`, onAsk: () => handleRequestSection('business_mentor') }];

  const ink = personal ? '#20402a' : '#5a2f0c';
  const skyItems = points;
  const asking = Object.values(sectionLoading).some(Boolean);

  return (
    <div className="space-y-10">
      <h1 className="sr-only">AI Mentor</h1>

      {/* What to read: years or shops, then which one */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="segmented mr-2 bg-white [&>button[aria-selected=true]]:bg-sunken [&>button[aria-selected=true]]:text-ink [&>button[aria-selected=true]]:shadow-none" role="tablist" aria-label="Which runs to read">
          <button type="button" role="tab" aria-selected={personal} onClick={() => setActiveTab('personal')} className="inline-flex items-center gap-2">
            <Wallet className="h-4 w-4" />
            Years
          </button>
          <button type="button" role="tab" aria-selected={!personal} onClick={() => setActiveTab('business')} className="inline-flex items-center gap-2">
            <Briefcase className="h-4 w-4" />
            Shops
          </button>
        </div>
        {!listLoading && pickRuns.length > 0 && (
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={personal ? 'Year to read' : 'Shop to read'}>
            {pickRuns.map((r) => {
              const on = r.runId === pickedId;
              const name = personal
                ? r.completed
                  ? `Year · ${r.grade}`
                  : `Month ${r.state?.month} of 12`
                : `${r.businessName || getBusinessChoice(r.businessType).name}${r.completed ? ` · ${r.grade}` : ` · Week ${r.state?.week}`}`;
              return (
                <button
                  key={r.runId}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => (personal ? handleSelectRun(r.runId) : handleSelectBusinessRun(r.runId))}
                  className={`num inline-flex h-11 items-center rounded-full px-4 text-[0.9375rem] transition-colors ${on ? 'bg-ink text-white' : 'bg-white/70 text-ink hover:bg-white'}`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!aiConfigured && aiStatus && (
        <ErrorNote>
          The mentor is offline right now. Your numbers are still here.{' '}
          <button
            type="button"
            onClick={() => {
              loadPersonalRuns();
              loadBusinessRuns();
            }}
            className="font-medium underline underline-offset-4"
          >
            Check again
          </button>
        </ErrorNote>
      )}
      {(listError || ctxError) && <ErrorNote>{listError || ctxError}</ErrorNote>}

      {listLoading || ctxLoading ? (
        <p className="flex items-center gap-2.5 py-16 text-[0.9375rem] text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-green" />
          {listLoading ? 'Finding your runs…' : 'Opening this run…'}
        </p>
      ) : pickRuns.length === 0 ? (
        <div className={`${personal ? 'panel-sage text-[#20402a]' : 'panel-apricot text-[#5a2f0c]'} relative isolate overflow-hidden rounded-[2rem] p-8 sm:p-12`}>
          <Silk tone={personal ? 'sage' : 'apricot'} seed={9} strands={80} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-80" />
          <p className="max-w-[22ch] text-[2rem] font-medium leading-tight tracking-[-0.03em]">
            {personal ? 'Play a few months, then come back and ask about them.' : 'Run a shop for a few weeks, then ask how it went.'}
          </p>
          <Link to={personal ? '/dashboard/personal-finance' : '/dashboard/business-simulation'} className="btn btn-primary mt-8 pr-5">
            {personal ? 'Start a year' : 'Pick a shop'}
            <span className="chip-arrow">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      ) : run ? (
        <>
          {/* The run, as one skyline */}
          <section
            aria-labelledby="run-heading"
            className={`${personal ? 'panel-sage' : 'panel-apricot'} relative isolate overflow-hidden rounded-[2rem] px-6 pb-7 pt-8 sm:px-10 sm:pb-9 sm:pt-10`}
            style={{ color: ink }}
          >
            <Silk tone={personal ? 'sage' : 'apricot'} seed={personal ? 9 : 7} strands={80} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-60" />
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
              <h2 id="run-heading" className="max-w-[20ch] text-[2.25rem] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[3.25rem]">
                <span className="num">{formatINR(personal ? run.state?.netWorth : run.state?.totalProfit)}</span>
                {personal
                  ? run.completed
                    ? ' After Twelve Months'
                    : ` After Month ${history.length}`
                  : ` Profit From Your ${activeBusinessRun.businessName || activeBusinessMeta?.name || 'Shop'}`}
              </h2>
              {run.grade && (
                <p className="flex items-baseline gap-3">
                  <span className="text-[4.5rem] font-light leading-[0.8] tracking-[-0.05em]">{run.grade}</span>
                  <span className="num text-[1rem]">{run.score}/100</span>
                </p>
              )}
            </div>
            <p className="num mt-4 text-[1rem]">
              {personal ? (
                <>
                  {formatINR(run.state?.savings)} saved ·{' '}
                  {(run.state?.debt ?? 0) > 0 ? <span className="text-[#8a2a16]">owes {formatINR(run.state.debt)}</span> : 'no debt'}
                  {interest > 0 && (
                    <span className="text-[#8a2a16]">
                      {' '}· {formatINR(interest)} lost to interest over {interestMonths} month{interestMonths === 1 ? '' : 's'}
                    </span>
                  )}
                </>
              ) : (
                <>
                  {formatINR(run.state?.totalRevenue)} sold · {formatINR(run.state?.remainingCash)} cash left
                </>
              )}
            </p>

            {skyItems.length > 0 ? (
              <div className="mt-6">
                <Skyline
                  items={skyItems}
                  tone={personal ? 'sage' : 'apricot'}
                  unit={personal ? 'Month' : 'Week'}
                  selected={personal ? selectedMonth : null}
                  onSelect={personal ? setSelectedMonth : null}
                  format={formatINR}
                />
              </div>
            ) : (
              <p className="mt-10 text-[1rem]">Play a {personal ? 'month' : 'week'} and the skyline starts.</p>
            )}

            {personal && selectedMonthEntry && (
              <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[1rem]">
                {MonthIcon && (
                  <span className={`grid h-8 w-8 place-items-center rounded-full ${monthEvent?.impactType === 'income' ? 'bg-green-soft text-green-deep' : 'bg-loss-soft text-loss'}`}>
                    <MonthIcon className="h-4 w-4" />
                  </span>
                )}
                <span className="font-medium">Month {selectedMonth}</span>
                {monthEvent && <span>{sentence(monthEvent.title)}</span>}
                {monthEvent && (
                  <span className={`num ${monthEvent.impactType === 'income' ? 'text-[#164428]' : 'text-[#8a2a16]'}`}>
                    {monthEvent.impactType === 'income' ? '+' : '−'}
                    {formatINR(monthEvent.amount)}
                  </span>
                )}
                <span className="num">
                  · saved {formatINR(selectedMonthEntry.breakdown?.savingsDeposit ?? 0)} · spent {formatINR(selectedMonthEntry.breakdown?.spendingBudget ?? 0)}
                </span>
              </p>
            )}
          </section>

          {/* Questions */}
          {openQuestions.length > 0 && (
            <section aria-labelledby="ask-heading" className="grid gap-6 px-1 lg:grid-cols-[16rem_1fr] lg:gap-10">
              <div>
                <h2 id="ask-heading" className="text-[1.25rem] font-medium tracking-[-0.02em]">
                  {thread.length ? 'Ask Something Else' : personal ? 'Ask About This Year' : 'Ask About This Shop'}
                </h2>
                <p className="mt-2 max-w-[30ch] text-[0.9375rem] leading-relaxed text-muted">
                  {personal ? 'Answers use only your months. Tap a column to ask about that month.' : 'Answers use only your weeks.'}
                </p>
              </div>
              <div className="space-y-1">
                {openQuestions.map((q) => (
                  <QuestionButton key={q.section} onClick={q.onAsk} disabled={!aiConfigured || asking}>
                    {q.ask}
                  </QuestionButton>
                ))}
              </div>
            </section>
          )}

          {/* Answers, newest first */}
          {thread.length > 0 && (
            <section aria-label="The mentor's answers" className="space-y-12 px-1">
              {[...thread].reverse().map((t) => (
                <Exchange
                  key={t.section}
                  question={t.question}
                  section={t.section}
                  loading={Boolean(sectionLoading[t.section])}
                  error={sectionErrors[t.section]}
                  advisory={sectionResponses[t.section]?.advisory}
                />
              ))}
            </section>
          )}
        </>
      ) : null}
    </div>
  );
}
