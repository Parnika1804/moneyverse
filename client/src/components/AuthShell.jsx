import { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import Logo from './Logo';
import Silk from './Silk';

/**
 * Auth screens: one rounded panel on a full sage field. The logo sits top left,
 * the other way in (log in / sign up) top right.
 */
export default function AuthShell({ title, subtitle, children, footer, swap, stamp }) {
  return (
    <div className="panel-sage relative isolate flex min-h-screen flex-col px-4 py-5 text-[#20402a] sm:px-8">
      <Silk tone="sage" seed={3} strands={140} fold={1.7} className="fixed inset-0 -z-10 h-full w-full" />
      <header className="flex items-center justify-between">
        <Logo />
        {swap}
      </header>

      <main className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-[28rem] rounded-[2rem] bg-white px-7 pb-9 pt-9 text-ink shadow-[0_2px_4px_rgb(22_24_26/0.05),0_40px_80px_-40px_rgb(22_24_26/0.45)] sm:px-10 sm:pb-10 sm:pt-10">
          {stamp && (
            <span className="mb-6 grid h-12 w-12 place-items-center rounded-full bg-green-soft text-green-deep" aria-hidden="true">
              <CheckCircle2 className="h-6 w-6" />
            </span>
          )}
          <h1 className="text-[2.25rem] font-medium leading-[1.02] tracking-[-0.03em] sm:text-[2.5rem]">{title}</h1>
          {subtitle && <p className="mt-2 text-[1rem] leading-relaxed text-ink-2">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <p className="mt-7 text-center text-[0.9375rem] text-ink-2">{footer}</p>}
        </div>
      </main>

      <p className="text-center text-[0.8125rem]">Virtual money only. Nothing here is financial advice.</p>
    </div>
  );
}

export function Field({ label, id, hint, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input id={id} className="field" {...props} />
      {hint && <p className="mt-1.5 text-[0.8125rem] text-muted">{hint}</p>}
    </div>
  );
}

export function PasswordField({ label, id, value, onChange, autoComplete, hint }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className="field pr-12"
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-canvas hover:text-ink"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-[0.8125rem] text-muted">{hint}</p>}
    </div>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-[1.125rem] bg-loss-soft p-3.5 text-[0.875rem] text-loss">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
