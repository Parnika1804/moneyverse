/**
 * The year (or the shop's quarter) as a skyline: one column per month, its height the
 * money you had at the end of it, and that month's surprise sitting on the roof.
 * Columns are buttons when onSelect is given.
 */
const TONES = {
  sage: { bar: 'bg-[#20402a]/22', barOn: 'bg-[#20402a]', text: 'text-[#20402a]' },
  apricot: { bar: 'bg-[#5a2f0c]/22', barOn: 'bg-[#5a2f0c]', text: 'text-[#5a2f0c]' },
};

export default function Skyline({ items, selected = null, onSelect = null, tone = 'sage', unit = 'Month', height = 'h-56', format }) {
  const t = TONES[tone] || TONES.sage;
  const values = items.map((d) => d.value);
  const min = Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const pct = (v) => 14 + ((v - min) / (max - min || 1)) * 86;

  return (
    <div>
      <ol className={`grid items-end gap-1.5 sm:gap-2.5 ${height}`} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((d, i) => {
          const Icon = d.icon;
          const on = selected === d.n;
          const label = `${unit} ${d.n}: ${d.label}${format ? `, ${format(d.value)}` : ''}`;
          const body = (
            <>
              <span
                className={`relative z-10 mb-1.5 grid h-7 w-7 place-items-center rounded-full ring-2 ring-white/90 transition-transform duration-300 sm:h-8 sm:w-8 ${
                  d.good ? 'bg-green-soft text-green-deep' : 'bg-loss-soft text-loss'
                } ${on ? 'scale-110' : ''}`}
                aria-hidden="true"
              >
                {Icon ? <Icon className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
              </span>
              <span
                className={`grow-h block w-full rounded-t-[0.625rem] transition-colors duration-300 ${on ? t.barOn : `${t.bar} group-hover:bg-[#16181a]/25`}`}
                style={{ height: `${pct(d.value)}%`, animationDelay: `${80 + i * 45}ms` }}
                aria-hidden="true"
              />
            </>
          );
          return (
            <li key={d.n} className="flex h-full min-w-0 flex-col items-center justify-end">
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(d.n)}
                  aria-pressed={on}
                  aria-label={label}
                  title={label}
                  className="group flex h-full w-full flex-col items-center justify-end rounded-t-[0.625rem] focus-visible:outline-offset-4"
                >
                  {body}
                </button>
              ) : (
                <span className="group flex h-full w-full flex-col items-center justify-end" title={label}>
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <ol className={`num mt-2 grid gap-1.5 text-center text-[0.75rem] sm:gap-2.5 ${t.text}`} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} aria-hidden="true">
        {items.map((d) => (
          <li key={d.n} className={selected === d.n ? 'font-semibold' : ''}>
            {d.n}
          </li>
        ))}
      </ol>
    </div>
  );
}
