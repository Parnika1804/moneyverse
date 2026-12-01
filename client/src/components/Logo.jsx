import { Link } from 'react-router-dom';

/**
 * MoneyVerse mark: a lowercase m drawn as two rising arches, with a coin
 * thrown up off the last one. Money, moving.
 */
export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path d="M5 30V18.5a5.5 5.5 0 0 1 11 0V30M16 18.5a5.5 5.5 0 0 1 11 0V30" fill="none" stroke="#2f6b42" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="30" cy="8.5" r="4" fill="#e8914a"/>
    </svg>
  );
}

export default function Logo({ to = '/', className = '' }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2.5 rounded-xl ${className}`}>
      <LogoMark />
      <span className="font-display text-[1.1875rem] font-semibold tracking-[-0.035em] text-ink">
        money<span className="font-normal text-[#2f6b42]">verse</span>
      </span>
    </Link>
  );
}
