import { formatINR, sentence } from '../personal/formatters';
import { getBusinessEventMeta } from './businessMeta';

/** Every week traded, as one ledger: what happened, what sold, what was left. */
export default function BusinessTimeline({ history = [] }) {
  return (
    <section aria-labelledby="weeks-heading" className="open-section">
      <h2 id="weeks-heading" className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
        Week by Week
      </h2>

      {history.length === 0 ? (
        <p className="mt-2 text-[0.9375rem] text-muted">Your weeks show up here as you trade.</p>
      ) : (
        <div className="-mx-2 mt-5 overflow-x-auto">
          <table className="num w-full min-w-[44rem] border-collapse text-left text-[0.9375rem]">
            <thead>
              <tr className="text-[0.8125rem] text-muted">
                <th scope="col" className="px-2 pb-3 font-normal">Week</th>
                <th scope="col" className="px-2 pb-3 font-normal">What happened</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Sold</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Revenue</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Costs</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Profit</th>
                <th scope="col" className="px-2 pb-3 text-right font-normal">Cash</th>
              </tr>
            </thead>
            <tbody>
              {[...history].reverse().map((entry) => {
                const meta = getBusinessEventMeta(entry.event?.type);
                const Icon = meta.icon;
                const b = entry.breakdown || {};
                const d = entry.decision || {};
                const up = (b.profit ?? 0) >= 0;
                return (
                  <tr key={entry.week} className="align-middle odd:bg-white/70 [&>td:first-child]:rounded-l-[0.875rem] [&>td:last-child]:rounded-r-[0.875rem]">
                    <td className="px-2 py-3.5 text-ink-2">{entry.week}</td>
                    <td className="px-2 py-3.5">
                      <span className="flex items-center gap-2.5">
                        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${meta.iconWrapClass}`}>
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-ink">{entry.event ? sentence(entry.event.title) : meta.label}</span>
                      </span>
                    </td>
                    <td className="px-2 py-3.5 text-right text-ink">
                      {b.unitsSold}
                      <span className="text-muted"> at {formatINR(d.sellingPrice)}</span>
                    </td>
                    <td className="px-2 py-3.5 text-right text-ink">{formatINR(b.revenue)}</td>
                    <td className="px-2 py-3.5 text-right text-ink">{formatINR(b.expenses)}</td>
                    <td className={`px-2 py-3.5 text-right ${up ? 'text-green-deep' : 'text-loss'}`}>
                      {up ? '+' : '−'}
                      {formatINR(Math.abs(b.profit ?? 0))}
                    </td>
                    <td className="px-2 py-3.5 text-right text-ink">{formatINR(b.remainingCash)}</td>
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
