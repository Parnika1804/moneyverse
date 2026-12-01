import { ArrowLeft, ArrowRight } from 'lucide-react';
import Silk from '../Silk';
import YearStrip from '../personal/YearStrip';
import BusinessCharts from './BusinessCharts';
import BusinessTimeline from './BusinessTimeline';
import { formatINR } from '../personal/formatters';
import { getBusinessChoice } from './businessMeta';

function getBusinessGradeSummary(grade) {
  switch (grade) {
    case 'A+':
      return {
        headline: 'A Profitable Quarter',
        summary:
          'Profit grew, stock rarely ran out and cash stayed healthy all 12 weeks.',
        pillClass: 'border-green/25 bg-green-soft text-green-deep',
      };
    case 'A':
      return {
        headline: 'Good Margins',
        summary:
          'Your prices held a margin even when supplier costs moved.',
        pillClass: 'border-green/25 bg-green-soft text-green-deep',
      };
    case 'B':
      return {
        headline: 'A Steady Shop',
        summary:
          'You made money most weeks. Tighter restocking and smaller ad spends would add more.',
        pillClass: 'border-line bg-sunken text-ink-2',
      };
    case 'C':
      return {
        headline: 'Profit Leaked Away',
        summary:
          'Cost spikes and too much or too little stock cut your profit. Match restocks to what sold.',
        pillClass: 'border-amber/30 bg-amber-soft text-amber-deep',
      };
    default:
      return {
        headline: 'Short on Cash',
        summary:
          'Rent, repairs and empty shelves drained the till. Try a leaner shop next time.',
        pillClass: 'border-loss/25 bg-loss-soft text-loss',
      };
  }
}

/** One or two plain sentences built from this student's own quarter. */
function storyOfTheQuarter(run) {
  const inr = (n) => `${n < 0 ? '−' : ''}${formatINR(Math.abs(Math.round(n)))}`;
  const history = run.history || [];
  const state = run.state || {};
  const parts = [`You made ${inr(state.totalProfit ?? 0)} in profit over ${history.length || 12} weeks.`];
  if (history.length > 1) {
    const byProfit = [...history].sort((a, b) => (b.breakdown?.profit ?? 0) - (a.breakdown?.profit ?? 0));
    const best = byProfit[0];
    const worst = byProfit.at(-1);
    parts.push(
      `Your best week was Week ${best.week} (${inr(best.breakdown?.profit ?? 0)}); your weakest was Week ${worst.week} (${inr(
        worst.breakdown?.profit ?? 0,
      )}).`,
    );
  }
  const unmet = history.reduce((sum, w) => sum + (w.breakdown?.unmetDemand || 0), 0);
  if (unmet > 0) parts.push(`${unmet.toLocaleString('en-IN')} customers left because you ran out of stock.`);
  return parts.join(' ');
}

export default function BusinessFinalResults({ run, onStartNew, onBackToLobby }) {
  if (!run) return null;

  const { state, score, grade, history = [], durationWeeks = 12, weeksCompleted = 12 } = run;
  const feedback = { ...getBusinessGradeSummary(grade), summary: storyOfTheQuarter(run) };
  const bizMeta = getBusinessChoice(run.businessType || state?.businessType);
  const BizIcon = bizMeta.icon;
  const totalProfitPositive = (state?.totalProfit ?? 0) >= 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBackToLobby} className="btn btn-ghost -ml-3">
          <ArrowLeft className="h-4 w-4" />
          All shops
        </button>
        <button type="button" onClick={onStartNew} className="btn btn-primary pr-5">
          Open another shop
          <span className="chip-arrow">
            <ArrowRight className="h-4 w-4" />
          </span>
        </button>
      </div>

      <section className="panel-apricot relative isolate overflow-hidden rounded-[1.75rem] p-6 text-[#5a2f0c] sm:p-8 lg:p-10">
        <Silk tone="apricot" seed={7} strands={90} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-85" />
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-start">
          <div className="max-w-[40rem]">
            <p className="flex items-center gap-2 text-[1rem]">
              <BizIcon className="h-5 w-5" />
              {run.businessName || bizMeta.name}
            </p>
            <h1 className="mt-3 text-[2rem] font-medium leading-[1.05] tracking-[-0.035em] sm:text-[2.75rem]">{feedback.headline}</h1>
            <p className="mt-4 text-[1.0625rem] leading-relaxed">{feedback.summary}</p>
          </div>
          <div className="shrink-0 text-right max-lg:text-left">
            <p className="text-[6rem] font-light leading-[0.85] tracking-[-0.05em]">{grade}</p>
            <p className="num mt-2 text-[1rem]">business score {score} / 100</p>
          </div>
        </div>
        <div className="mt-10">
          <YearStrip kind="business" history={history} total={durationWeeks} />
        </div>
      </section>

      <dl className="open-section grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
        {[
          ['Total profit', state?.totalProfit, totalProfitPositive ? 'text-green-deep' : 'text-loss'],
          ['Revenue', state?.totalRevenue, 'text-ink'],
          ['Cash left', state?.remainingCash, 'text-ink'],
          ['Stock left', null, 'text-ink'],
        ].map(([k, v, c]) => (
          <div key={k}>
            <dt className="text-[0.9375rem] text-muted">{k}</dt>
            <dd className={`num mt-1 text-[2rem] font-light leading-tight tracking-[-0.03em] ${c}`}>
              {v === null ? `${state?.inventory ?? 0} units` : formatINR(v)}
            </dd>
          </div>
        ))}
      </dl>

      {/* Charts & Full 12-Week Timeline */}
      <BusinessCharts history={history} />

      <BusinessTimeline history={history} />
    </div>
  );
}
