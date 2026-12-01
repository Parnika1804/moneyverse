import { ArrowLeft, ArrowRight } from 'lucide-react';
import FinancialCharts from './FinancialCharts';
import YearStrip from './YearStrip';
import Silk from '../Silk';
import MonthTimeline from './MonthTimeline';
import { formatINR } from './formatters';

function getGradeSummary(grade) {
  switch (grade) {
    case 'A+':
      return {
        headline: 'Every Month Under Control',
        summary:
          'You saved every month, kept spending under salary and cleared your debt.',
        pillClass: 'border-green/25 bg-green-soft text-green-deep',
      };
    case 'A':
      return {
        headline: 'A Strong Year',
        summary:
          'Your savings covered the surprises and net worth grew most months.',
        pillClass: 'border-green/25 bg-green-soft text-green-deep',
      };
    case 'B':
      return {
        headline: 'A Steady Year',
        summary:
          'You finished ahead. A bigger cushion or earlier repayments would have reached an A.',
        pillClass: 'border-line bg-sunken text-ink-2',
      };
    case 'C':
      return {
        headline: 'A Year With Leaks',
        summary:
          'Surprise bills and interest ate into your growth. Save a fixed share from Month 1 next time.',
        pillClass: 'border-amber/30 bg-amber-soft text-amber-deep',
      };
    default:
      return {
        headline: 'A Hard Year',
        summary:
          'Spending and 2% monthly interest outran your salary. Try again with a smaller spending budget.',
        pillClass: 'border-loss/25 bg-loss-soft text-loss',
      };
  }
}

/** One or two plain sentences built from this student's own year. */
function storyOfTheYear(run) {
  const inr = (n) => formatINR(Math.round(n));
  const history = run.history || [];
  const state = run.state || {};
  const interest = history.reduce((sum, m) => sum + (m.breakdown?.interestAccrued || 0), 0);
  const interestMonths = history.filter((m) => (m.breakdown?.interestAccrued || 0) > 0).length;
  const worst = history
    .filter((m) => m.event && m.event.impactType !== 'income')
    .sort((a, b) => (b.event.amount || 0) - (a.event.amount || 0))[0];

  const parts = [`You finished with ${inr(state.netWorth)} in net worth and ${inr(state.savings)} saved.`];
  if (interest > 0) {
    parts.push(
      `Interest cost you ${inr(interest)} over ${interestMonths} month${interestMonths === 1 ? '' : 's'}${
        state.debt > 0 ? `, and you still owe ${inr(state.debt)}` : ''
      }.`,
    );
  } else {
    parts.push('You never paid a rupee of interest.');
  }
  if (worst) parts.push(`The biggest surprise was in Month ${worst.month}: ${worst.event.title.toLowerCase()}, ${inr(worst.event.amount)}.`);
  return parts.join(' ');
}

export default function FinalResultsView({ run, onStartNew, onBackToLobby, starting }) {
  if (!run) return null;

  const { state, score, grade, history = [], durationMonths = 12, monthsCompleted = 12 } = run;
  const feedback = { ...getGradeSummary(grade), summary: storyOfTheYear(run) };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBackToLobby} className="btn btn-ghost -ml-3">
          <ArrowLeft className="h-4 w-4" />
          All years
        </button>
        <button type="button" onClick={onStartNew} disabled={starting} className="btn btn-primary pr-5">
          {starting ? 'Starting…' : 'Start a new year'}
          <span className="chip-arrow">
            <ArrowRight className="h-4 w-4" />
          </span>
        </button>
      </div>

      <section className="panel-sage relative isolate overflow-hidden rounded-[1.75rem] p-6 text-[#20402a] sm:p-8 lg:p-10">
        <Silk tone="sage" seed={4} strands={90} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-85" />
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-start">
          <div className="max-w-[40rem]">
            <h1 className="text-[2rem] font-medium leading-[1.05] tracking-[-0.035em] sm:text-[2.75rem]">{feedback.headline}</h1>
            <p className="mt-4 text-[1.0625rem] leading-relaxed">{feedback.summary}</p>
          </div>
          <div className="shrink-0 text-right max-lg:text-left">
            <p className="text-[6rem] font-light leading-[0.85] tracking-[-0.05em]">{grade}</p>
            <p className="num mt-2 text-[1rem]">health score {score} / 100</p>
          </div>
        </div>
        <div className="mt-10">
          <YearStrip history={history} total={durationMonths} />
        </div>
      </section>

      <section aria-labelledby="ended-heading" className="open-section">
        {(() => {
          const wallet = Math.max(0, state?.wallet ?? 0);
          const savings = Math.max(0, state?.savings ?? 0);
          const debt = Math.max(0, state?.debt ?? 0);
          const total = wallet + savings || 1;
          return (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id="ended-heading" className="text-[1.25rem] font-medium tracking-[-0.02em]">
                  Where Your Money Ended Up
                </h2>
                <p className="num text-[1rem] text-ink-2">
                  net worth <span className="figure text-[1.5rem] text-ink">{formatINR(state?.netWorth)}</span>
                </p>
              </div>
              <div className="mt-5 flex h-14 overflow-hidden rounded-[1rem]" role="img" aria-label={`Wallet ${formatINR(wallet)}, savings ${formatINR(savings)}, debt ${formatINR(debt)}`}>
                <span className="fill-x h-full bg-ink" style={{ width: `${(wallet / total) * 100}%` }} />
                <span className="fill-x h-full border-l-2 border-[#f1efea] bg-green [animation-delay:150ms]" style={{ width: `${(savings / total) * 100}%` }} />
              </div>
              {debt > 0 && (
                <div className="mt-1.5 flex justify-end">
                  <span className="fill-x h-2.5 rounded-full bg-loss [animation-delay:300ms]" style={{ width: `${Math.max(1.5, (debt / total) * 100)}%` }} />
                </div>
              )}
              <ul className="num mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[0.9375rem]">
                <li className="flex items-center gap-2 text-ink-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-ink" aria-hidden="true" /> Wallet <span className="text-ink">{formatINR(wallet)}</span>
                </li>
                <li className="flex items-center gap-2 text-ink-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-green" aria-hidden="true" /> Savings <span className="text-green-deep">{formatINR(savings)}</span>
                </li>
                <li className="flex items-center gap-2 text-ink-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-loss" aria-hidden="true" /> Still owed <span className={debt > 0 ? 'text-loss' : 'text-ink'}>{formatINR(debt)}</span>
                </li>
              </ul>
            </>
          );
        })()}
      </section>

      {/* Charts & Full 12-Month Timeline */}
      <FinancialCharts history={history} />

      <MonthTimeline history={history} />
    </div>
  );
}
