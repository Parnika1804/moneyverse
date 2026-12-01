/** Shared pieces that carry the reference's details. */
import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';

/**
 * Money is shown as it is: no counting up. Kept as a hook so callers stay unchanged.
 */
export function useCountUp(value) {
  return Number(value) || 0;
}

/** A rupee amount, shown at its value. */
export function CountINR({ value, className = '' }) {
  const shown = useCountUp(value ?? 0);
  const fmt = (n) => `${n < 0 ? '−' : ''}₹${Math.abs(Math.round(n)).toLocaleString('en-IN')}`;
  return (
    <span className={className} aria-label={fmt(Number(value) || 0)}>
      <span aria-hidden="true">{fmt(shown)}</span>
    </span>
  );
}

/** Adds .is-in to an element when it scrolls into view (once). */
export function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add('is-in');
          io.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px 40px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

/**
 * Dialog behaviour for the event popups: focus moves in on open, Tab stays inside,
 * Escape closes, and focus returns to where it was.
 */
export function useDialog(onClose) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement;
    const panel = ref.current;
    const focusables = () =>
      panel ? [...panel.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')] : [];
    const first = focusables().at(-1) || panel;
    first?.focus({ preventScroll: true });

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const [head, tail] = [items[0], items.at(-1)];
      if (e.shiftKey && document.activeElement === head) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault();
        head.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, []);

  return ref;
}

/** ₹ amount with the paise dimmed, like "$47,713.84" in the reference. */
export function Money({ value, paise = true, className = '', dimClass = 'text-[#96938b]' }) {
  const n = Number(value) || 0;
  const negative = n < 0;
  const abs = Math.abs(n);
  const whole = Math.trunc(abs).toLocaleString('en-IN');
  const fraction = Math.round((abs % 1) * 100)
    .toString()
    .padStart(2, '0');
  return (
    <span className={`num ${className}`}>
      {negative ? '−' : ''}₹{whole}
      {paise && <span className={dimClass}>.{fraction}</span>}
    </span>
  );
}

/**
 * Small change chip. The arrow follows the direction; the colour follows whether
 * that direction is good. Pass upIsGood={false} for costs, where a rise is bad.
 */
export function ChangeChip({ value, suffix = '%', upIsGood = true }) {
  const up = value >= 0;
  const good = up === upIsGood;
  return (
    <span
      className={`num inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-[0.8125rem] font-medium ${
        good ? 'bg-green-soft text-green-deep' : 'bg-loss-soft text-loss'
      }`}
      title={`${up ? 'Up' : 'Down'} ${Math.abs(value).toFixed(1)}${suffix} on the week before`}
    >
      {up ? <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.4} /> : <ArrowDown className="h-3.5 w-3.5" strokeWidth={2.4} />}
      {Math.abs(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
      {suffix}
    </span>
  );
}

/** White card with the reference's radius and title block. */
export function Panel({ title, subtitle, action, children, className = '', bodyClass = '' }) {
  return (
    <section className={`rounded-[1.75rem] bg-canvas p-6 sm:p-8 ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {title && <h2 className="text-[1.125rem] font-medium leading-tight tracking-[-0.01em] text-ink">{title}</h2>}
            {subtitle && <p className="mt-1 text-[0.875rem] text-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

/** Black pill button: "+ Add card" in the reference. */
export function BlackPill({ as: Tag = 'button', className = '', children, ...props }) {
  return (
    <Tag
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-5 py-3 text-[0.9375rem] text-white transition-colors hover:bg-[#2b2e31] active:scale-[0.98] disabled:opacity-45 ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

/** Outlined pill: "Manage contacts" in the reference. */
export function OutlinePill({ as: Tag = 'button', className = '', children, ...props }) {
  return (
    <Tag
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 py-3 text-[0.9375rem] text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-colors hover:bg-sunken disabled:opacity-45 ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

/** Six-month style bar chart with weekday-like labels underneath. */
export function Bars({ values, labels, color = 'coral', highlight = -1, height = 'h-28', format }) {
  const max = Math.max(1, ...values);
  const fill = {
    coral: 'bg-coral',
    teal: 'bg-teal',
    amber: 'bg-amber',
  }[color];
  return (
    <div>
      <div className={`relative flex ${height} items-end gap-3 border-b border-dashed border-line-strong`}>
        {[0.33, 0.66].map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${f * 100}%` }} />
        ))}
        {values.map((v, i) => (
          <div key={i} className="relative flex h-full flex-1 items-end justify-center" title={format ? format(v) : String(v)}>
            <div
              className={`w-full max-w-[1.75rem] rounded-t-[0.5rem] ${fill} ${
                highlight >= 0 && highlight !== i ? 'opacity-35' : ''
              }`}
              style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      {labels && (
        <div className="mt-2 flex gap-3">
          {labels.map((l, i) => (
            <span key={i} className="num flex-1 text-center text-[0.8125rem] text-muted">
              {l}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** A tiny line of values (net worth, profit) that draws itself. Ends on a dot. */
export function Spark({ values = [], color = '#2f7a4c', className = 'h-8 w-full', label }) {
  if (values.length < 2) return <div className={className} aria-hidden="true" />;
  const W = 240;
  const H = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const x = (i) => 3 + (i / (values.length - 1)) * (W - 6);
  const y = (v) => H - 4 - ((v - min) / (max - min || 1)) * (H - 8);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const id = `spark-${color.replace('#', '')}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={`overflow-visible ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${x(values.length - 1)} ${H} L${x(0)} ${H} Z`} fill={`url(#${id})`} />
      <path d={d} pathLength="1" className="draw-line" fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={x(values.length - 1)} cy={y(values.at(-1))} r="3.5" fill="#fff" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
