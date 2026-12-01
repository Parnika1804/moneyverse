import { CountINR, useDialog } from '../ui';
import { AlertTriangle, ArrowRight, Award, X } from 'lucide-react';
import { formatINR, sentence } from '../personal/formatters';
import { getBusinessEventMeta } from './businessMeta';

export default function BusinessEventModal({ stepResponse, onClose }) {
  if (!stepResponse || !stepResponse.event) return null;
  return <BusinessEventModalDialog stepResponse={stepResponse} onClose={onClose} />;
}

function BusinessEventModalDialog({ stepResponse, onClose }) {
  const panelRef = useDialog(onClose);

  const { event, breakdown, state, score, grade, weeksCompleted, completed } = stepResponse;
  const meta = getBusinessEventMeta(event.type);
  const Icon = meta.icon;
  const profit = breakdown?.profit ?? 0;
  const isProfit = profit >= 0;

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="business-event-modal-title"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="modal-panel relative my-auto w-full max-w-lg rounded-[2rem] bg-canvas p-7 shadow-[0_30px_60px_-24px_rgb(22_24_26/0.45)] outline-none sm:p-9"
      >
        <button
          type="button"
          onClick={onClose}
          className="icon-btn absolute right-5 top-5 h-10 w-10"
          aria-label="Close weekly summary"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <span className={`grid h-11 w-11 place-items-center rounded-full ${meta.iconWrapClass}`}>
            <Icon className="h-5 w-5" />
          </span>
          <span className="num text-[0.9375rem] text-muted">Week {weeksCompleted}</span>
        </div>
        <h2 id="business-event-modal-title" className="mt-5 text-[1.75rem] font-medium leading-[1.1] tracking-[-0.03em] text-ink">
          {sentence(event.title)}
        </h2>
        <p className="mt-2 text-[1rem] leading-relaxed text-ink-2">{event.description}</p>

        {breakdown && (
          <div className="mt-7 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className={`num text-[3rem] font-light leading-none tracking-[-0.045em] ${isProfit ? 'text-green-deep' : 'text-loss'}`}>
              {isProfit ? '+' : '−'}
              <CountINR value={Math.abs(profit)} />
            </span>
            <span className="text-[1rem] text-ink-2">{isProfit ? 'profit' : 'loss'} this week</span>
          </div>
        )}

        {breakdown?.unpaidShortfall > 0 && (
          <p className="mt-4 flex items-start gap-2.5 text-[0.9375rem] text-loss">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              You were <span className="num">{formatINR(breakdown.unpaidShortfall)}</span> short. It carries into next week.
            </span>
          </p>
        )}

        {breakdown && state && (
          <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 pt-2 sm:grid-cols-4">
            <div>
              <dt className="text-[0.8125rem] text-muted">Sold</dt>
              <dd className="num mt-1 text-[1.125rem] text-ink">
                {breakdown.unitsSold}
                <span className="text-muted"> / {breakdown.customerDemand}</span>
              </dd>
            </div>
            <div>
              <dt className="text-[0.8125rem] text-muted">Revenue</dt>
              <dd className="num mt-1 text-[1.125rem] text-ink">{formatINR(breakdown.revenue)}</dd>
            </div>
            <div>
              <dt className="text-[0.8125rem] text-muted">Costs</dt>
              <dd className="num mt-1 text-[1.125rem] text-ink">{formatINR(breakdown.expenses)}</dd>
            </div>
            <div>
              <dt className="text-[0.8125rem] text-muted">Score</dt>
              <dd className="num mt-1 text-[1.125rem] text-ink">
                {score}
                <span className="text-muted"> · {grade}</span>
              </dd>
            </div>
          </dl>
        )}

        {breakdown && state && (
          <p className="num mt-5 text-[0.875rem] text-muted">
            {formatINR(state.remainingCash)} cash · {state.inventory} units left
            {breakdown.unmetDemand > 0 && (
              <span className="text-loss"> · {breakdown.unmetDemand} customers left without buying</span>
            )}
          </p>
        )}

        {stepResponse.xpAwarded > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="tag tag-amber num rise-in">+{stepResponse.xpAwarded} XP</span>
            {(stepResponse.newlyEarnedBadges || []).map((badge) => (
              <span key={badge.name} className="tag tag-green rise-in [animation-delay:150ms]">
                <Award className="h-3.5 w-3.5" />
                New badge: {badge.name}
              </span>
            ))}
          </div>
        )}

        <button type="button" onClick={onClose} className="btn btn-primary mt-8 w-full">
          {completed ? 'See your 12-week report' : `Continue to Week ${state?.week}`}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
