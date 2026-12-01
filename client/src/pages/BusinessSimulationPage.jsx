import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Banknote,
  Briefcase,
  Calendar,
  Clock,
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react';
import {
  fetchBusinessHistory,
  peekApiCache,
  startBusinessSimulation,
  stepBusinessSimulation,
} from '../lib/api';
import { formatDateTime, formatINR } from '../components/personal/formatters';
import Silk from '../components/Silk';
import YearStrip from '../components/personal/YearStrip';
import { CountINR } from '../components/ui';
import { BUSINESS_CHOICES, getBusinessChoice } from '../components/business/businessMeta';
import BusinessEventModal from '../components/business/BusinessEventModal';
import BusinessCharts from '../components/business/BusinessCharts';
import BusinessTimeline from '../components/business/BusinessTimeline';
import BusinessFinalResults from '../components/business/BusinessFinalResults';

function extractApiError(err, fallback) {
  return err?.response?.data?.error || err?.message || fallback;
}

const SHOP_TONES = {
  cafe: { tab: 'bg-[#f6c79c] text-[#5a2f0c]', silk: 'apricot', seed: 5 },
  bakery: { tab: 'bg-[#f9dcc0] text-[#5a2f0c]', silk: 'apricot', seed: 8 },
  clothing_store: { tab: 'bg-[#eeb487] text-[#5a2f0c]', silk: 'apricot', seed: 13 },
};

/** The selected shop's price window: cost at the left, the most you can charge at the right. */
function ShopDetail({ choice }) {
  const price = Number(choice.recommendedPrice);
  const span = choice.priceMax - choice.unitCost;
  const at = ((price - choice.unitCost) / span) * 100;
  return (
    <div key={choice.key} className="pt-2">
      <p className="text-[0.875rem]">What you can charge</p>
      <div className="relative mt-10">
        <span
          className="absolute -top-9 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#5a2f0c] px-2.5 py-1 text-[0.8125rem] text-[#fbeee2] num"
          style={{ left: `${at}%` }}
        >
          start at ₹{price.toLocaleString('en-IN')}
        </span>
        <span className="absolute -top-2 h-2 w-px -translate-x-1/2 bg-[#5a2f0c]" style={{ left: `${at}%` }} aria-hidden="true" />
        <div className="h-3 rounded-full bg-gradient-to-r from-green-deep/25 via-green-deep/70 to-loss/60" />
        <div className="num mt-2 flex justify-between text-[0.8125rem]">
          <span>₹{choice.unitCost.toLocaleString('en-IN')} · break even</span>
          <span>₹{choice.priceMax.toLocaleString('en-IN')} · few buy</span>
        </div>
      </div>
      <dl className="mt-7 grid grid-cols-2 gap-4">
        <div>
          <dt className="text-[0.8125rem]">Rent and staff</dt>
          <dd className="num mt-0.5 text-[1.375rem] font-light tracking-[-0.02em] text-ink">₹{choice.fixedWeekly.toLocaleString('en-IN')}<span className="text-[0.9375rem]"> / wk</span></dd>
        </div>
        <div>
          <dt className="text-[0.8125rem]">Units to cover it</dt>
          <dd className="num mt-0.5 text-[1.375rem] font-light tracking-[-0.02em] text-ink">
            {Math.ceil(choice.fixedWeekly / (price - choice.unitCost))}
            <span className="text-[0.9375rem]"> a week</span>
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function BusinessSimulationPage() {
  const [runs, setRuns] = useState(() => {
    const cached = peekApiCache('/business/history');
    return Array.isArray(cached?.runs) ? cached.runs : [];
  });
  const [historyLoading, setHistoryLoading] = useState(() => !peekApiCache('/business/history'));
  const [historyError, setHistoryError] = useState('');

  const [selectedType, setSelectedType] = useState('cafe');
  const [activeRun, setActiveRun] = useState(null);
  const [viewMode, setViewMode] = useState('lobby'); // 'lobby' | 'play' | 'results'

  const [starting, setStarting] = useState(false);
  const [resumingRunId, setResumingRunId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [validationError, setValidationError] = useState('');

  // Weekly decision form inputs (sent directly to POST /api/business/step; zero client math)
  const [restockUnits, setRestockUnits] = useState('80');
  const [sellingPrice, setSellingPrice] = useState('180');
  const [marketingSpend, setMarketingSpend] = useState('1500');

  const [latestStepModal, setLatestStepModal] = useState(null);

  const startLockRef = useRef(false);
  const submitLockRef = useRef(false);

  const loadRuns = useCallback(async () => {
    if (!peekApiCache('/business/history')) setHistoryLoading(true);
    setHistoryError('');
    try {
      const data = await fetchBusinessHistory();
      setRuns(Array.isArray(data?.runs) ? data.runs : []);
    } catch (err) {
      setHistoryError(extractApiError(err, 'We couldn’t load your shops. Refresh to try again.'));
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  function seedFormDefaultsForRun(run) {
    const choice = getBusinessChoice(run?.businessType || run?.state?.businessType);
    const lastDecision =
      Array.isArray(run?.history) && run.history.length > 0
        ? run.history[run.history.length - 1]?.decision
        : null;

    setRestockUnits(String(lastDecision?.restockUnits ?? choice.defaultRestock));
    setSellingPrice(
      String(
        lastDecision?.sellingPrice ??
          run?.state?.recommendedPrice ??
          choice.recommendedPrice,
      ),
    );
    setMarketingSpend(String(lastDecision?.marketingSpend ?? '1500'));
    setActionError('');
    setValidationError('');
  }

  async function handleStartBusiness(businessTypeKey = selectedType) {
    if (startLockRef.current || starting) return;
    startLockRef.current = true;
    setStarting(true);
    setActionError('');
    setValidationError('');

    try {
      const started = await startBusinessSimulation(businessTypeKey);
      const freshRun = {
        runId: started.runId,
        type: 'business_simulation',
        businessType: started.businessType,
        businessName: started.businessName,
        status: started.completed ? 'completed' : 'active',
        completed: Boolean(started.completed),
        durationWeeks: started.state?.durationWeeks || 12,
        weeksCompleted: started.weeksCompleted ?? 0,
        state: started.state,
        score: started.score,
        grade: started.grade,
        history: [],
        createdAt: started.createdAt,
      };

      setActiveRun(freshRun);
      setLatestStepModal(null);
      seedFormDefaultsForRun(freshRun);
      setViewMode('play');
      setRuns((prev) => [freshRun, ...prev.filter((r) => r.runId !== freshRun.runId)]);
    } catch (err) {
      setActionError(extractApiError(err, 'We couldn’t open a new shop. Try again in a moment.'));
    } finally {
      setStarting(false);
      startLockRef.current = false;
    }
  }

  async function handleOpenRun(runId) {
    if (resumingRunId) return;
    setResumingRunId(runId);
    setActionError('');
    setValidationError('');

    try {
      const data = await fetchBusinessHistory(runId);
      const loadedRun = data?.run;
      if (!loadedRun) {
        throw new Error('Business run details were not returned by the server.');
      }

      setActiveRun(loadedRun);
      setLatestStepModal(null);
      seedFormDefaultsForRun(loadedRun);
      setViewMode(loadedRun.completed ? 'results' : 'play');
    } catch (err) {
      setActionError(extractApiError(err, 'We couldn’t open that shop. Try again in a moment.'));
    } finally {
      setResumingRunId('');
    }
  }

  async function handleSubmitWeeklyDecisions(event) {
    event.preventDefault();
    if (!activeRun || submitLockRef.current || submitting) return;

    setValidationError('');
    setActionError('');

    const parsedRestock = Number(restockUnits === '' ? 0 : restockUnits);
    const parsedPrice = Number(sellingPrice);
    const parsedMarketing = Number(marketingSpend === '' ? 0 : marketingSpend);

    if (!Number.isInteger(parsedRestock) || parsedRestock < 0) {
      setValidationError('Restock units must be a whole number (0 or greater).');
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setValidationError('Please enter a valid selling price.');
      return;
    }

    if (
      activeRun.state?.minPrice &&
      activeRun.state?.maxPrice &&
      (parsedPrice < activeRun.state.minPrice || parsedPrice > activeRun.state.maxPrice)
    ) {
      setValidationError(
        `Selling price for ${activeRun.businessName} must be between ${formatINR(activeRun.state.minPrice)} and ${formatINR(activeRun.state.maxPrice)}.`,
      );
      return;
    }

    if (!Number.isFinite(parsedMarketing) || parsedMarketing < 0) {
      setValidationError('Marketing spend must be ₹0 or greater.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);

    try {
      const response = await stepBusinessSimulation({
        runId: activeRun.runId,
        restockUnits: parsedRestock,
        sellingPrice: parsedPrice,
        marketingSpend: parsedMarketing,
      });

      const serverEntry = {
        week: response.weeksCompleted,
        decision: response.decision,
        breakdown: response.breakdown,
        event: response.event,
        scoreAfterWeek: response.score,
      };

      const updatedRun = {
        ...activeRun,
        state: response.state,
        score: response.score,
        grade: response.grade,
        weeksCompleted: response.weeksCompleted,
        completed: Boolean(response.completed),
        status: response.completed ? 'completed' : 'active',
        history: [...(activeRun.history || []), serverEntry],
      };

      setActiveRun(updatedRun);
      setRuns((prev) => [updatedRun, ...prev.filter((item) => item.runId !== updatedRun.runId)]);
      setLatestStepModal(response);
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to submit weekly decisions.'));
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  }

  function handleCloseEventModal() {
    const isCompleted = Boolean(latestStepModal?.completed || activeRun?.completed);
    setLatestStepModal(null);
    if (isCompleted) {
      setViewMode('results');
    }
  }

  function handleBackToLobby() {
    setLatestStepModal(null);
    setActionError('');
    setValidationError('');
    setViewMode('lobby');
    loadRuns();
  }

  const activeRuns = runs.filter((r) => !r.completed);
  const completedRuns = runs.filter((r) => r.completed);
  const selectedChoice = getBusinessChoice(selectedType);

  // ==========================================
  // VIEW 3: FINAL RESULTS SCREEN
  // ==========================================
  if (viewMode === 'results' && activeRun) {
    return (
      <div className="">
        <BusinessFinalResults
          run={activeRun}
          onStartNew={handleBackToLobby}
          onBackToLobby={handleBackToLobby}
        />
      </div>
    );
  }

  // ==========================================
  // VIEW 2: ACTIVE WEEKLY BUSINESS SIMULATION
  // ==========================================
  if (viewMode === 'play' && activeRun) {
    const state = activeRun.state || {};
    const durationWeeks = activeRun.durationWeeks || state.durationWeeks || 12;
    const weeksCompleted = activeRun.weeksCompleted ?? activeRun.history?.length ?? 0;
    const bizChoice = getBusinessChoice(activeRun.businessType || state.businessType);
    const BizIcon = bizChoice.icon;
    const weeksPlayed = activeRun.completed ? durationWeeks : Math.max(0, (state.week || 1) - 1);
    const totalProfitPositive = (state.totalProfit ?? 0) >= 0;
    const latestEntry =
      Array.isArray(activeRun.history) && activeRun.history.length > 0
        ? activeRun.history[activeRun.history.length - 1]
        : null;

    return (
      <div className="space-y-4">
        {/* Run header: the reference's black card */}
        <section className="panel-apricot relative isolate overflow-hidden rounded-[1.75rem] p-6 sm:p-8 text-[#5a2f0c]">
          <Silk tone="apricot" seed={7} strands={90} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-85" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBackToLobby}
              className="btn btn-sm btn-on-panel"
            >
              <ArrowLeft className="h-4 w-4" />
              All shops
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

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_1.2fr] lg:items-end">
            <div>
              <p className="flex items-center gap-2 text-[0.9375rem]">
                <BizIcon className="h-4 w-4" /> {activeRun.businessName || bizChoice.name} · cash in hand
              </p>
              <p className="num mt-2 text-[3rem] leading-none tracking-[-0.04em] sm:text-[3.75rem]">
                <CountINR value={state.remainingCash} />
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-4">
              {[
                ['Stock', `${state.inventory ?? 0} units`, ''],
                ['Revenue', formatINR(state.totalRevenue), 'text-green-deep'],
                [totalProfitPositive ? 'Profit' : 'Loss', formatINR(state.totalProfit), totalProfitPositive ? 'text-green-deep' : 'text-loss'],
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
              kind="business"
              history={activeRun.history || []}
              total={durationWeeks}
              next={activeRun.completed ? null : state.week}
            />
            <p className="num mt-2 text-[0.8125rem]">
              {weeksPlayed} of {durationWeeks} weeks played · rent and staff {formatINR(state.weeklyFixedCost)} a week
            </p>
          </div>
        </section>

        {/* Weekly Decisions Form */}
        <section className="bg-canvas rounded-[1.75rem] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              
              <div>
                <h2 className="text-[1.5rem] font-medium tracking-[-0.02em] text-ink">
                  Your Choices for Week {state.week}
                </h2>
                <p className="text-[0.8125rem] text-muted">
                  Stock, price, marketing.
                </p>
              </div>
            </div>
          </div>

          {(validationError || actionError) && (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-loss/25 bg-loss-soft p-3.5 text-[0.8125rem] text-loss">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
              <span>{validationError || actionError}</span>
            </div>
          )}

          <form onSubmit={handleSubmitWeeklyDecisions} className="mt-6 space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              {/* Restock units */}
              <div>
                <label
                  htmlFor="restockUnits"
                  className="block text-[1rem] font-medium text-ink"
                >
                  Restock units
                </label>
                <p className="mt-1 text-[0.875rem] text-muted">
                  Wholesale cost: {formatINR(state.unitCost)} / unit
                </p>
                <input
                  id="restockUnits"
                  type="number"
                  min={0}
                  step={1}
                  required
                  disabled={submitting || activeRun.completed}
                  value={restockUnits}
                  onChange={(e) => setRestockUnits(e.target.value)}
                  className="field num mt-3 text-[1.25rem] tracking-[-0.01em] disabled:opacity-50"
                />
              </div>

              {/* Selling Price */}
              <div>
                <label
                  htmlFor="sellingPrice"
                  className="block text-[1rem] font-medium text-ink"
                >
                  Selling price (₹)
                </label>
                {(() => {
                  const price = Number(sellingPrice);
                  const outside =
                    sellingPrice !== '' && (price < (state.minPrice ?? 0) || price > (state.maxPrice ?? Infinity));
                  return (
                    <p
                      id="price-hint"
                      className={`num mt-1 text-[0.875rem] transition-colors ${outside ? 'text-loss' : 'text-muted'}`}
                      aria-live="polite"
                    >
                      {outside
                        ? `Pick between ${formatINR(state.minPrice)} and ${formatINR(state.maxPrice)}.`
                        : `${formatINR(state.minPrice)} to ${formatINR(state.maxPrice)} · ${formatINR(state.recommendedPrice)} sells well`}
                    </p>
                  );
                })()}
                <input
                  id="sellingPrice"
                  type="number"
                  min={state.minPrice || 1}
                  max={state.maxPrice || 10000}
                  step={5}
                  required
                  disabled={submitting || activeRun.completed}
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  aria-describedby="price-hint"
                  className="field num mt-3 text-[1.25rem] tracking-[-0.01em] disabled:opacity-50"
                />
              </div>

              {/* Marketing Spend */}
              <div>
                <label
                  htmlFor="marketingSpend"
                  className="block text-[1rem] font-medium text-ink"
                >
                  Marketing spend (₹)
                </label>
                <p className="mt-1 text-[0.875rem] text-muted">
                  Boosts customer demand (₹0 – ₹25,000)
                </p>
                <input
                  id="marketingSpend"
                  type="number"
                  min={0}
                  max={25000}
                  step={250}
                  required
                  disabled={submitting || activeRun.completed}
                  value={marketingSpend}
                  onChange={(e) => setMarketingSpend(e.target.value)}
                  className="field num mt-3 text-[1.25rem] tracking-[-0.01em] disabled:opacity-50"
                />
              </div>
            </div>

            <div className="flex flex-col items-stretch justify-between gap-3 pt-5 sm:flex-row sm:items-center">
              <p className="text-[0.8125rem] text-muted">
                You can’t undo a week.
              </p>
              <button
                type="submit"
                disabled={submitting || activeRun.completed}
                className="btn btn-primary"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Working out Week {state.week}…
                  </>
                ) : (
                  <>
                    Run Week {state.week}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Financial Charts & Week by week */}
        {(activeRun.history || []).length > 0 && <BusinessCharts history={activeRun.history || []} />}

        <BusinessTimeline
          durationWeeks={durationWeeks}
          weeksCompleted={weeksCompleted}
          currentWeek={state.week}
          completed={activeRun.completed}
          history={activeRun.history || []}
        />

        {/* Weekly Event & Result Modal */}
        <BusinessEventModal stepResponse={latestStepModal} onClose={handleCloseEventModal} />
      </div>
    );
  }

  // ==========================================
  // VIEW 1: BUSINESS CHOICE & RESUME LOBBY
  // ==========================================
  const liveShop = activeRuns[0] || null;
  return (
    <div className="space-y-4">
      {/* Hero: same shape as Personal Finance, in the shop's apricot */}
      <section className="panel-apricot relative isolate overflow-hidden rounded-[1.75rem] text-[#5a2f0c]">
        <Silk tone="apricot" seed={7} strands={90} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-85" />
        <div className="grid grid-cols-1 gap-10 p-6 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:items-end lg:p-10">
          <div>
            <h1 className="max-w-[18ch] text-[2.25rem] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[3rem]">
              <span className="num">₹50,000</span>, a Shop and Twelve Weeks
            </h1>
            <p className="mt-3 max-w-[46ch] text-[1.0625rem] leading-relaxed">Pick what to sell, set a price and buy stock. Each week, customers, rent and one surprise decide your profit.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {liveShop ? (
                <button type="button" onClick={() => handleOpenRun(liveShop.runId)} disabled={Boolean(resumingRunId)} className="btn btn-primary pr-5">
                  Continue Week {liveShop.state?.week ?? 1}
                  <span className="chip-arrow">
                    {resumingRunId ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  </span>
                </button>
              ) : (
                <a href="#pick-heading" className="btn btn-primary pr-5">
                  Pick a shop
                  <span className="chip-arrow">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </a>
              )}
            </div>
          </div>

          <div className="lg:pl-10">
            {liveShop ? (
              <>
                <p className="flex items-baseline justify-between text-[0.9375rem]">
                  <span>{liveShop.businessName || getBusinessChoice(liveShop.businessType).name} so far</span>
                  <span className="num">Week {liveShop.state?.week ?? 1} of {liveShop.durationWeeks ?? 12}</span>
                </p>
                <p className="num mt-3 text-[2.5rem] font-light leading-none tracking-[-0.04em]">{formatINR(liveShop.state?.remainingCash ?? 0)}</p>
                <p className="num mt-2 text-[0.875rem]">cash in the till · {liveShop.state?.inventory ?? 0} units in stock</p>
                <div className="mt-5">
                  <YearStrip kind="business" history={liveShop.history || []} total={liveShop.durationWeeks ?? 12} next={liveShop.state?.week ?? 1} size="sm" onLight />
                </div>
              </>
            ) : (
              <>
                <p className="text-[0.9375rem]">Rent and staff come out every week</p>
                <p className="num mt-3 text-[2.5rem] font-light leading-none tracking-[-0.04em]">₹4,000–₹5,500</p>
                <p className="mt-2 text-[0.875rem]">so every unsold unit is money sitting on a shelf</p>
                <ol className="mt-5 grid h-14 grid-cols-12 items-end gap-1" aria-hidden="true">
                  {[38, 52, 44, 61, 30, 72, 58, 90, 47, 66, 80, 100].map((h, i) => (
                    <li key={i} className="rounded-t-[4px] bg-[#5a2f0c]/70" style={{ height: `${h}%`, animationDelay: `${120 + i * 50}ms` }} />
                  ))}
                </ol>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Errors */}
      {(actionError || historyError) && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-loss/25 bg-loss-soft p-4 text-[0.8125rem] text-loss">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
          <span>{actionError || historyError}</span>
        </div>
      )}

      {/* Pick a shop: one panel, three shops compared on the same rupee ruler */}
      <section aria-labelledby="pick-heading" className="open-section scroll-mt-6">
        <div className="px-3">
          <h2 id="pick-heading" className="text-[1.25rem] font-medium tracking-[-0.02em]">
            Pick a Shop
          </h2>
          <p className="mt-1 text-[0.9375rem] text-muted">Same ruler for all three: what a unit costs you, and what you keep at a good price.</p>
        </div>

        <div className="mt-6 grid gap-8 px-1 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
          <div>
            <div className="mb-2 grid grid-cols-[2.75rem_8.5rem_1fr] items-center gap-4 px-3 text-[0.75rem] sm:grid-cols-[2.75rem_10rem_1fr]">
              <span />
              <span />
              <span className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5"><i className="h-2 w-3 rounded-sm bg-[#5a2f0c]/70" aria-hidden="true" />cost</span>
                <span className="inline-flex items-center gap-1.5"><i className="h-2 w-3 rounded-sm bg-green-deep" aria-hidden="true" />profit at a good price</span>
              </span>
            </div>
            <div className="space-y-1.5" role="radiogroup" aria-label="Shop type">
              {BUSINESS_CHOICES.map((choice, i) => {
                const Icon = choice.icon;
                const selected = choice.key === selectedType;
                const price = Number(choice.recommendedPrice);
                const SCALE = 1000;
                return (
                  <button
                    key={choice.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedType(choice.key)}
                    className={`grid w-full grid-cols-[2.75rem_8.5rem_1fr] items-center gap-4 rounded-[1.25rem] p-3 text-left transition-[background-color,box-shadow] duration-300 sm:grid-cols-[2.75rem_10rem_1fr] ${
                      selected ? 'bg-white ring-[1.5px] ring-[#5a2f0c]/50' : 'hover:bg-white/60'
                    }`}
                  >
                    <span className={`grid h-11 w-11 place-items-center rounded-full ${selected ? 'bg-[#5a2f0c] text-[#fbeee2]' : 'bg-white/60'}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[1.0625rem] font-medium leading-tight tracking-[-0.015em]">{choice.name}</span>
                      <span className="num mt-0.5 block text-[0.8125rem]">₹{choice.unitCost} a unit</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="relative flex h-3.5 flex-1 overflow-hidden rounded-full bg-[#5a2f0c]/10">
                        <span
                          className="h-full bg-[#5a2f0c]/70"
                          style={{ width: `${(choice.unitCost / SCALE) * 100}%`, animationDelay: `${150 + i * 90}ms` }}
                        />
                        <span
                          className="h-full bg-green-deep"
                          style={{ width: `${((price - choice.unitCost) / SCALE) * 100}%`, animationDelay: `${350 + i * 90}ms` }}
                        />
                      </span>
                      <span className="num w-[4.75rem] text-right text-[0.9375rem] text-green-deep">
                        +₹{price - choice.unitCost}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-5">
            <ShopDetail choice={selectedChoice} />
            <div className="flex flex-wrap items-center justify-between gap-4 px-1">
              <p className="max-w-[30ch] text-[1rem] leading-snug">{selectedChoice.description}</p>
              <button type="button" onClick={() => handleStartBusiness(selectedType)} disabled={starting} className="btn btn-primary pr-5">
                {starting ? `Opening your ${selectedChoice.name.toLowerCase()}…` : `Open the ${selectedChoice.name.toLowerCase()}`}
                <span className="chip-arrow">
                  {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                </span>
              </button>
            </div>
          </div>
        </div>

      </section>

      {/* Your shops */}
      <section className="open-section">
        <div className="px-3 pb-2">
          <h2 className="text-[1.25rem] font-medium tracking-[-0.02em]">Your Shops</h2>
        </div>
        {historyLoading ? (
          <p className="flex items-center gap-2.5 px-3 py-10 text-[0.9375rem] text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-amber" /> Loading your shops…
          </p>
        ) : runs.length === 0 ? (
          <p className="px-3 py-10 text-[0.9375rem] text-muted">No shops yet. Pick one above and open it.</p>
        ) : (
          <ul>
            {[...activeRuns, ...completedRuns].map((run) => {
              const choice = getBusinessChoice(run.businessType);
              const Icon = choice.icon;
              const profit = run.state?.totalProfit ?? 0;
              return (
                <li key={run.runId}>
                  <button
                    type="button"
                    onClick={() => handleOpenRun(run.runId)}
                    disabled={Boolean(resumingRunId)}
                    className="group grid w-full grid-cols-[3.25rem_1fr_auto] items-center gap-4 rounded-[1.25rem] p-3 text-left transition-colors hover:bg-sunken md:grid-cols-[3.25rem_14rem_1fr_8rem] md:gap-8"
                  >
                    <span className={`grid h-13 w-13 place-items-center rounded-full ${SHOP_TONES[choice.key]?.tab || 'bg-sunken'}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[1.0625rem] text-ink">
                        {run.businessName || choice.name}
                        {run.completed && <span className="num ml-2 text-[0.9375rem] text-muted">{run.grade}</span>}
                      </span>
                      <span className="block text-[0.875rem] text-muted">
                        {run.completed ? `Finished · score ${run.score}/100` : `Week ${run.state?.week ?? 1} of 12 is next`}
                      </span>
                    </span>
                    <span className="hidden md:block">
                      <YearStrip
                        kind="business"
                        history={run.history || []}
                        total={run.durationWeeks ?? run.state?.durationWeeks ?? 12}
                        next={run.completed ? null : run.state?.week ?? 1}
                        size="sm"
                        onLight
                      />
                    </span>
                    <span className="text-right">
                      <span className={`num block text-[1.0625rem] ${profit < 0 ? 'text-loss' : 'text-ink'}`}>{formatINR(profit)}</span>
                      <span className="block text-[0.8125rem] text-muted">{run.completed ? (profit < 0 ? 'Loss' : 'Profit') : 'Continue'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
