import { CountINR, useDialog } from '../ui';
import { ArrowRight, Award, ShieldAlert, X } from 'lucide-react';
import { formatINR, getEventMeta, sentence } from './formatters';

export default function EventModal({ stepResponse, onClose }) {
  if (!stepResponse || !stepResponse.event) return null;
  return <EventModalDialog stepResponse={stepResponse} onClose={onClose} />;
}

function EventModalDialog({ stepResponse, onClose }) {
  const panelRef = useDialog(onClose);

  const { event, breakdown, state, score, grade, monthsCompleted, completed } = stepResponse;
  const meta = getEventMeta(event.type);
  const Icon = meta.icon;
  const isIncome = event.impactType === 'income';

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="modal-panel relative my-auto w-full max-w-lg rounded-[2rem] bg-canvas p-7 shadow-[0_30px_60px_-24px_rgb(22_24_26/0.45)] outline-none sm:p-9"
      >
        <button type="button" onClick={onClose} className="icon-btn absolute right-5 top-5 h-10 w-10" aria-label="Close month summary">
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <span className={`grid h-11 w-11 place-items-center rounded-full ${meta.iconWrapClass}`}>
            <Icon className="h-5 w-5" />
          </span>
          <span className="num text-[0.9375rem] text-muted">Month {monthsCompleted}</span>
        </div>
        <h2 id="event-modal-title" className="mt-5 text-[1.75rem] font-medium leading-[1.1] tracking-[-0.03em] text-ink">
          {sentence(event.title)}
        </h2>
        <p className="mt-2 text-[1rem] leading-relaxed text-ink-2">{event.description}</p>

        <div className="mt-7 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className={`num text-[3rem] font-light leading-none tracking-[-0.045em] ${isIncome ? 'text-green-deep' : 'text-loss'}`}>
            {isIncome ? '+' : '−'}
            <CountINR value={event.amount} />
          </span>
          <span className="text-[1rem] text-ink-2">{isIncome ? 'into your wallet' : 'out of your money'}</span>
        </div>

        {breakdown && (breakdown.savingsUsedForEmergency > 0 || breakdown.emergencyDebtAdded > 0) && (
          <div className="mt-4 space-y-1.5 text-[0.9375rem]">
            {breakdown.savingsUsedForEmergency > 0 && (
              <p className="flex items-start gap-2.5 text-ink-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
                <span>
                  Your wallet ran short, so <span className="num text-ink">{formatINR(breakdown.savingsUsedForEmergency)}</span> came out of savings.
                </span>
              </p>
            )}
            {breakdown.emergencyDebtAdded > 0 && (
              <p className="flex items-start gap-2.5 text-loss">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <span className="num">{formatINR(breakdown.emergencyDebtAdded)}</span> more became debt at 2% a month.
                </span>
              </p>
            )}
          </div>
        )}

        {breakdown && state && (
          <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 pt-2 sm:grid-cols-4">
            <div>
              <dt className="text-[0.8125rem] text-muted">Wallet</dt>
              <dd className="num mt-1 text-[1.125rem] text-ink">{formatINR(state.wallet)}</dd>
            </div>
            <div>
              <dt className="text-[0.8125rem] text-muted">Savings</dt>
              <dd className="num mt-1 text-[1.125rem] text-green-deep">{formatINR(state.savings)}</dd>
            </div>
            <div>
              <dt className="text-[0.8125rem] text-muted">Debt</dt>
              <dd className={`num mt-1 text-[1.125rem] ${state.debt > 0 ? 'text-loss' : 'text-ink'}`}>{formatINR(state.debt)}</dd>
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

        {breakdown && (
          <p className="num mt-5 text-[0.875rem] text-muted">
            Saved {formatINR(breakdown.savingsDeposit)} · spent {formatINR(breakdown.spendingBudget)}
            {breakdown.interestAccrued > 0 && <span className="text-loss"> · {formatINR(breakdown.interestAccrued)} interest</span>}
            {breakdown.priorRentAdjustmentPaid > 0 && <span> · rent up {formatINR(breakdown.priorRentAdjustmentPaid)}</span>}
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
          {completed ? 'See your year' : `Continue to Month ${state?.month}`}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
