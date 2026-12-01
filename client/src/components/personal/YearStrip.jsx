import { formatINR, getEventMeta } from './formatters';
import { getBusinessEventMeta } from '../business/businessMeta';

/**
 * The year as twelve tiles. Played months show the surprise that landed
 * (green for money in, red for money out); the next month is outlined;
 * the rest wait, faint.
 */
export default function YearStrip({ history = [], total = 12, next = null, size = 'lg', onLight = false, kind = 'personal', selected = null, onSelect = null, cols = 12 }) {
  const shop = kind === 'business';
  const unit = shop ? 'Week' : 'Month';
  const byMonth = new Map(history.map((m) => [shop ? m.week : m.month, m]));
  const lg = size === 'lg';

  return (
    <ol
      className={`grid ${lg ? 'gap-1.5 sm:gap-2' : 'gap-1'}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      aria-label={`${history.length} of ${total} ${unit.toLowerCase()}s played`}
    >
      {Array.from({ length: total }, (_, i) => {
        const month = i + 1;
        const entry = byMonth.get(month);
        const isNext = next === month;
        const event = entry?.event;
        const meta = event ? (shop ? getBusinessEventMeta(event.type) : getEventMeta(event.type)) : null;
        const Icon = meta?.icon;
        const profit = entry?.breakdown?.profit ?? 0;
        const income = shop ? profit >= 0 : event?.impactType === 'income';

        const tone = entry
          ? event || shop
            ? income
              ? 'bg-green-soft text-green-deep'
              : 'bg-loss-soft text-loss'
            : 'bg-white text-ink-2'
          : isNext
            ? 'bg-white text-ink ring-2 ring-inset ring-ink'
            : onLight
              ? 'bg-ink/[0.07] text-transparent'
              : 'bg-white/60 text-transparent';

        const label = entry
          ? shop
            ? `Week ${month}: ${profit >= 0 ? 'profit' : 'loss'} ${formatINR(Math.abs(profit))}${event ? `, ${event.title}` : ''}`
            : `Month ${month}${event ? `: ${event.title}, ${income ? '+' : '−'}${formatINR(event.amount)}` : ''}`
          : isNext
            ? `${unit} ${month}: next to play`
            : `${unit} ${month}: not played yet`;

        return (
          <li
            key={month}
            title={label}
            aria-label={onSelect ? undefined : label}
            className={`relative grid place-items-center rounded-[0.75rem] ${lg ? 'h-12 sm:h-16' : 'h-8'} ${tone} ${
              onSelect && selected === month ? 'ring-[3px] ring-ink ring-offset-2 ring-offset-[#f1efea]' : ''
            }`}
            style={{ animationDelay: `${120 + i * 40}ms` }}
          >
            {onSelect && entry && (
              <button
                type="button"
                onClick={() => onSelect(month)}
                aria-pressed={selected === month}
                aria-label={label}
                className="absolute inset-0 z-10 rounded-[0.75rem] transition-transform duration-200 hover:-translate-y-0.5"
              />
            )}
            {lg && (
              <span className="num absolute left-2 top-1.5 text-[0.75rem] leading-none max-sm:hidden" aria-hidden="true">
                {month}
              </span>
            )}
            {Icon ? (
              <Icon className={lg ? 'h-4 w-4 sm:h-5 sm:w-5' : 'h-3.5 w-3.5'} aria-hidden="true" />
            ) : isNext && lg ? (
              <span className="text-[0.6875rem] font-medium max-sm:hidden" aria-hidden="true">
                Next
              </span>
            ) : isNext ? (
              <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden="true" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
