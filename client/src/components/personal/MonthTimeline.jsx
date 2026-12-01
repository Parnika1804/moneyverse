import { formatINR, getEventMeta, sentence } from './formatters';

/** Every month played, as one ledger: what happened, what you chose, where it left you. */
export default function MonthTimeline({ history = [] }) {
  return (
    <section aria-labelledby="months-heading" className="open-section">
      <h2 id="months-heading" className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
        Month by Month
      </h2>

      {history.length === 0 ? (
        <p className="mt-2 text-[0.9375rem] text-muted">Your months show up here as you play.</p>
      ) : (
        <div className="-mx-2 mt-5 overflow-x-auto">
          <table className="num w-full min-w-[44rem] border-collapse text-left text-[0.9375rem]">
            <thead>
              <tr className="text-[0.8125rem] text-muted">
                <th scope="col" className="px-2 pb-3 font-normal">Month</th>
                <th scope="col" className="px-2 pb-3 font-normal">What happened</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Saved</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Spent</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Wallet</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Savings</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Debt</th>
              </tr>
            </thead>
            <tbody>
              {[...history].reverse().map((entry) => {
                const meta = getEventMeta(entry.event?.type);
                const Icon = meta.icon;
                const income = entry.event?.impactType === 'income';
                const b = entry.breakdown || {};
                return (
                  <tr key={entry.month} className="align-middle odd:bg-white/70 [&>td:first-child]:rounded-l-[0.875rem] [&>td:last-child]:rounded-r-[0.875rem]">
                    <td className="px-2 py-3.5 text-ink-2">{entry.month}</td>
                    <td className="px-2 py-3.5">
                      {entry.event ? (
                        <span className="flex items-center gap-2.5">
                          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${income ? 'bg-green-soft text-green-deep' : 'bg-loss-soft text-loss'}`}>
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-ink">{sentence(entry.event.title)}</span>
                          <span className={income ? 'text-green-deep' : 'text-loss'}>
                            {income ? '+' : '−'}
                            {formatINR(entry.event.amount)}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted">A quiet month</span>
                      )}
                    </td>
                    <td className="px-2 py-3.5 text-right text-ink">{formatINR(b.savingsDeposit)}</td>
                    <td className="px-2 py-3.5 text-right text-ink">{formatINR(b.spendingBudget)}</td>
                    <td className="px-2 py-3.5 text-right text-ink">{formatINR(b.endingWallet)}</td>
                    <td className="px-2 py-3.5 text-right text-green-deep">{formatINR(b.endingSavings)}</td>
                    <td className={`px-2 py-3.5 text-right ${b.endingDebt > 0 ? 'text-loss' : 'text-muted'}`}>{formatINR(b.endingDebt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
