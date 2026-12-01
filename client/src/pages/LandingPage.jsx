import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Gift,
  Home,
  Menu,
  Minus,
  Plus,
  Sparkles,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import Silk from '../components/Silk';
import { useReveal } from '../components/ui';

// One real year from the simulation engine, played with a steady 20–40% savings plan.
const SAMPLE_NET_WORTH = [35700, 46320, 61220, 72220, 89996, 105750, 111433, 120985, 129436, 140886, 151235, 165383];
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/* The four moments the story stops on. Every figure is from the sample year above. */
const BEATS = [
  { month: 1, icon: Stethoscope, tone: 'loss', title: 'A clinic visit. −₹6,300.', body: 'Month one, and life already happens. The wallet covers it.' },
  { month: 3, icon: TrendingUp, tone: 'gain', title: 'Saving a fifth adds up.', body: 'Net worth passes ₹60,000 by month three.' },
  { month: 7, icon: TrendingDown, tone: 'loss', title: 'The slowest month.', body: 'Only ₹5,683 added. Something cost more than planned.' },
  { month: 12, icon: Gift, tone: 'gain', title: '₹1,65,383 by month twelve.', body: 'Every rupee of it came from the choices made.' },
];

/* What landed in each month of the sample year. Months 1, 3, 7 and 12 carry the beats above. */
const SAMPLE_EVENTS = [
  { icon: Stethoscope, good: false, label: 'A clinic visit, −₹6,300' },
  { icon: Gift, good: true, label: 'A small bonus' },
  { icon: TrendingUp, good: true, label: 'Saving a fifth starts to show' },
  { icon: Home, good: false, label: 'Rent went up' },
  { icon: Briefcase, good: true, label: 'Weekend freelance work' },
  { icon: Gift, good: true, label: 'Performance bonus' },
  { icon: TrendingDown, good: false, label: 'The slowest month: prices went up' },
  { icon: Briefcase, good: true, label: 'Side income' },
  { icon: Stethoscope, good: false, label: 'Another clinic bill' },
  { icon: Gift, good: true, label: 'Festival bonus' },
  { icon: Briefcase, good: true, label: 'Side income' },
  { icon: Gift, good: true, label: 'Year-end bonus' },
];

function Reveal({ as: Tag = 'div', className = '', ...props }) {
  const ref = useReveal();
  return <Tag ref={ref} className={`reveal ${className}`} {...props} />;
}

const CLINIC_BILL = 6300;

/** A playable month. Settles the surprise the way the simulator does: wallet, then savings, then debt. */
function MonthDemo({ startTo }) {
  const [savePct, setSavePct] = useState(20);
  const [spend, setSpend] = useState(18000);
  const salary = 30000;
  const save = Math.round((salary * savePct) / 100);
  const left = 30000 + salary - save - spend;
  const fromWallet = Math.max(0, Math.min(left, CLINIC_BILL));
  const gap = CLINIC_BILL - fromWallet;
  const fromSavings = Math.min(save, gap);
  const debt = gap - fromSavings;
  const wallet = Math.max(0, left - CLINIC_BILL);
  const savings = save - fromSavings;

  const outcome =
    debt > 0
      ? { color: 'text-loss', text: `Wallet and savings ran out. ${inr(debt)} became debt at 2% a month.` }
      : fromSavings > 0
        ? { color: 'text-ink', text: `Your wallet ran short, so ${inr(fromSavings)} came out of savings.` }
        : { color: 'text-green-deep', text: 'Your wallet covered it. Savings untouched, no debt.' };

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-20">
      <div>
        <h2 className="text-[2.25rem] font-medium leading-[1.05] tracking-[-0.03em] sm:text-[3rem]">Your Turn</h2>
        <p className="num mt-3 text-[1.125rem] text-ink-2">Month 1. {inr(salary)} lands.</p>

        <div className="mt-10 space-y-9">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="demo-save" className="text-[1rem] text-ink">
                Save
              </label>
              <p className="num text-[1.5rem] font-light tracking-[-0.02em] text-ink">
                {inr(save)} <span className="text-[1rem] text-muted">{savePct}%</span>
              </p>
            </div>
            <input
              id="demo-save"
              type="range"
              min={0}
              max={100}
              step={5}
              value={savePct}
              onChange={(e) => setSavePct(Number(e.target.value))}
              style={{ '--fill': `${savePct}%` }}
              className="range mt-3 w-full"
            />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="demo-spend" className="text-[1rem] text-ink">
                Spend
              </label>
              <p className="num text-[1.5rem] font-light tracking-[-0.02em] text-ink">{inr(spend)}</p>
            </div>
            <input
              id="demo-spend"
              type="range"
              min={0}
              max={50000}
              step={1000}
              value={spend}
              onChange={(e) => setSpend(Number(e.target.value))}
              style={{ '--fill': `${(spend / 50000) * 100}%` }}
              className="range mt-3 w-full"
            />
          </div>
        </div>

        <Link to={startTo} className="btn btn-primary mt-10 pr-5">
          Play the real year
          <span className="chip-arrow">
            <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      </div>

      <div className="rounded-[2rem] bg-loss-soft p-8 sm:p-10" aria-live="polite">
        <div className="flex items-center gap-3 text-ink-2">
          <Stethoscope className="h-5 w-5 text-loss" aria-hidden="true" />
          <p className="text-[1rem]">A clinic visit you didn’t plan for</p>
        </div>
        <p className="num mt-3 text-[3.5rem] font-light leading-none tracking-[-0.045em] text-loss sm:text-[4.5rem]">
          −{inr(CLINIC_BILL)}
        </p>

        <dl className="mt-10 grid grid-cols-3 gap-4">
          {[
            ['Wallet', wallet, 'text-ink'],
            ['Savings', savings, 'text-green-deep'],
            ['Debt', debt, debt > 0 ? 'text-loss' : 'text-ink'],
          ].map(([k, v, c]) => (
            <div key={k}>
              <dt className="text-[0.875rem] text-ink-2">{k}</dt>
              <dd className={`num mt-1 text-[1.5rem] font-light tracking-[-0.02em] sm:text-[1.875rem] ${c}`}>{inr(v)}</dd>
            </div>
          ))}
        </dl>
        <p key={outcome.text} className={`rise-in mt-6 text-[1.0625rem] leading-snug ${outcome.color}`}>
          {outcome.text}
        </p>
      </div>
    </div>
  );
}

/* ---------- Layout pieces ---------- */

/** A section of the page. Open on the ground like the app's screens; white only where a product shot needs a stage. */
function Canvas({ as: Tag = 'section', className = '', white = false, children, ...props }) {
  return (
    <Tag className={`mx-3 rounded-[2.25rem] px-5 py-12 sm:mx-5 sm:px-10 sm:py-16 lg:px-16 ${white ? 'bg-white' : ''} ${className}`} {...props}>
      {children}
    </Tag>
  );
}

/** Heading on the left, its one paragraph on the right. */
function SectionHead({ id, title, children }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
      <h2 id={id} className="max-w-[16ch] text-[2.25rem] font-medium leading-[1.04] tracking-[-0.035em] sm:text-[3.25rem]">
        {title}
      </h2>
      <p className="max-w-[46ch] text-[1rem] leading-relaxed text-ink-2 lg:justify-self-end">{children}</p>
    </div>
  );
}

/* ---------- Hero: the sample year as a product shot ---------- */

/** Net worth across the sample year, drawn like a chart card in the app. Hover reads any month. */
function NetWorthCard() {
  const [m, setM] = useState(11);
  const W = 640;
  const H = 230;
  const max = 180000;
  const x = (i) => 40 + (i / 11) * (W - 60);
  const y = (v) => H - 26 - (v / max) * (H - 50);
  const pts = SAMPLE_NET_WORTH.map((v, i) => [x(i), y(v)]);
  const d = pts
    .map((p, i) => {
      if (!i) return `M${p[0]} ${p[1]}`;
      const p0 = pts[i - 2] || pts[i - 1];
      const p1 = pts[i - 1];
      const p3 = pts[i + 1] || p;
      return `C${p1[0] + (p[0] - p0[0]) / 6} ${p1[1] + (p[1] - p0[1]) / 6} ${p[0] - (p3[0] - p1[0]) / 6} ${p[1] - (p3[1] - p1[1]) / 6} ${p[0]} ${p[1]}`;
    })
    .join(' ');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return (
    <div className="min-w-0 rounded-[1.5rem] bg-white p-5 shadow-[0_1px_2px_rgb(22_24_26/0.05),0_18px_40px_-24px_rgb(22_24_26/0.25)] sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[1.0625rem] font-medium text-ink">Net Worth</p>
        <span className="num rounded-full bg-[#f1efea] px-3 py-1.5 text-[0.8125rem] text-ink-2">Sample year</span>
      </div>
      {/* On a phone the chart keeps its proportions and scrolls sideways instead of shrinking */}
      <div className="-mx-2 mt-4 overflow-x-auto px-2 pb-1 [scrollbar-width:none]">
      <div className="relative min-w-[32rem]" onMouseLeave={() => setM(11)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label="Net worth in the sample year, ₹35,700 in month one to ₹1,65,383 in month twelve">
          <defs>
            <linearGradient id="nw-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2f7a4c" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#2f7a4c" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 50000, 100000, 150000].map((v) => (
            <g key={v}>
              <line x1="40" x2={W} y1={y(v)} y2={y(v)} stroke="#16181a" strokeOpacity="0.06" />
              <text x="0" y={y(v) + 4} className="num fill-[#64615a] text-[11px]">
                {v ? `₹${v / 1000}k` : '₹0'}
              </text>
            </g>
          ))}
          <rect x={x(m) - 14} y={y(SAMPLE_NET_WORTH[m])} width="28" height={H - 26 - y(SAMPLE_NET_WORTH[m])} rx="14" fill="#2f7a4c" fillOpacity="0.16" />
          <path d={`${d} L${x(11)} ${H - 26} L${x(0)} ${H - 26} Z`} fill="url(#nw-fill)" />
          <path d={d} pathLength="1" className="draw-line" fill="none" stroke="#2f7a4c" strokeWidth="3" strokeLinecap="round" />
          <circle cx={x(m)} cy={y(SAMPLE_NET_WORTH[m])} r="6" fill="#fff" stroke="#2f7a4c" strokeWidth="3" />
          {months.map((mo, i) => (
            <text key={mo} x={x(i)} y={H - 4} textAnchor="middle" className={`text-[11px] ${i === m ? 'fill-[#16181a] font-semibold' : 'fill-[#64615a]'}`}>
              {mo}
            </text>
          ))}
          {SAMPLE_NET_WORTH.map((_, i) => (
            <rect key={i} x={x(i) - (W - 60) / 22} y="0" width={(W - 60) / 11} height={H} fill="transparent" onMouseEnter={() => setM(i)} />
          ))}
        </svg>
        <span
          className="num pointer-events-none absolute -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-full bg-[#2f7a4c] px-3 py-1 text-[0.8125rem] text-white transition-[left,top] duration-300 ease-[var(--ease-out-expo)]"
          style={{ left: `${(x(m) / W) * 100}%`, top: `${(y(SAMPLE_NET_WORTH[m]) / H) * 100}%` }}
          aria-live="polite"
        >
          {inr(SAMPLE_NET_WORTH[m])}
        </span>
      </div>
      </div>
      <p className="mt-3 text-[0.875rem] text-ink-2" aria-live="polite">
        Month {m + 1}: {SAMPLE_EVENTS[m].label}
      </p>
    </div>
  );
}

/* ---------- Three modules, each with a small piece of its real screen ---------- */

function SplitPreview() {
  const parts = [
    ['Save', 20, 'bg-[#2f7a4c]'],
    ['Spend', 60, 'bg-[#16181a]'],
    ['Cushion', 20, 'bg-[#2f7a4c]/25'],
  ];
  return (
    <div className="w-full max-w-[17rem]">
      <p className="num text-[0.8125rem] text-[#20402a]">Month 4 · ₹30,000 salary</p>
      <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-white">
        {parts.map(([k, w, c]) => (
          <span key={k} className={c} style={{ width: `${w}%` }} />
        ))}
      </div>
      <ul className="num mt-3 grid grid-cols-3 gap-2 text-[0.75rem] text-[#20402a]">
        <li>Save ₹6,000</li>
        <li>Spend ₹18,000</li>
        <li>Keep ₹6,000</li>
      </ul>
    </div>
  );
}

function ShopPreview() {
  const shops = [
    ['Café', 8, 10],
    ['Bakery', 12, 14],
    ['Clothing', 45, 50],
  ];
  return (
    <ul className="w-full max-w-[17rem] space-y-2.5">
      {shops.map(([n, cost, profit]) => (
        <li key={n} className="grid grid-cols-[4.5rem_1fr] items-center gap-3 text-[0.8125rem] text-[#5a2f0c]">
          <span>{n}</span>
          <span className="flex h-3 overflow-hidden rounded-full bg-white">
            <span className="bg-[#5a2f0c]/70" style={{ width: `${cost}%` }} />
            <span className="bg-[#2f7a4c]" style={{ width: `${profit}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function QuizPreview() {
  return (
    <div className="w-full max-w-[17rem] text-[#2f2563]">
      <p className="text-[0.8125rem] leading-snug">₹15,000 at 2% a month. How much interest is added next month?</p>
      <ul className="num mt-3 space-y-1.5 text-[0.8125rem]">
        {['₹150', '₹300', '₹3,000'].map((o) => (
          <li key={o} className={`flex items-center justify-between rounded-full px-3 py-1.5 ${o === '₹300' ? 'bg-[#2f7a4c] text-white' : 'bg-white'}`}>
            {o}
            {o === '₹300' && <CheckCircle2 className="h-3.5 w-3.5" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

const MODULES = [
  {
    name: 'Personal Finance', to: 'personal-finance', tint: 'bg-[#e3efe1]', preview: SplitPreview,
    body: 'Twelve months on ₹30,000. Split each salary between saving, spending and paying back debt, then live with the clinic bill or the rent hike that lands.',
  },
  {
    name: 'Run a Shop', to: 'business-simulation', tint: 'bg-[#fbe9d8]', preview: ShopPreview,
    body: 'Twelve weeks with ₹50,000 and a café, bakery or clothing store. Set the price, buy the stock, pay rent and staff, and watch what customers do.',
  },
  {
    name: 'Six Short Lessons', to: 'learning-hub', tint: 'bg-[#ebe7fa]', preview: QuizPreview,
    body: 'Banking, budgeting, loans, tax, business and inflation, each worked through in rupees. Right answers earn XP and a place on the leaderboard.',
  },
];

/* ---------- Questions ---------- */

const FAQ = {
  'Getting Started': [
    ['Do I need a bank account or any real money?', 'No. Everything runs on virtual rupees. You never connect a bank, a card or UPI.'],
    ['What do I do in a turn?', 'Pick a year or a shop. Each turn you make a few choices, a surprise lands, and you see where your money ended up.'],
    ['Can I stop halfway?', 'Yes. Your year and your shop are saved after every turn, so you can come back to the next month whenever you like.'],
  ],
  'The Money': [
    ['Is any of this financial advice?', 'No. MoneyVerse is for practice. It shows how choices play out; it does not tell you what to do with real money.'],
    ['Where do the numbers come from?', 'The simulator on our server works out every month and week. The app only shows what it returns.'],
    ['Why rupees?', 'Because the salaries, rents, clinic bills and festival rushes are the ones a student in India meets.'],
  ],
  'The Mentor': [
    ['What does the AI mentor look at?', 'Only the numbers from your own years and shops: what you saved, spent, borrowed and priced, month by month.'],
    ['Can the mentor be wrong?', 'It can phrase things badly. The figures it quotes come from your saved results, so check them against your months.'],
  ],
};

function Questions() {
  const tabs = Object.keys(FAQ);
  const [tab, setTab] = useState(tabs[0]);
  const [open, setOpen] = useState(0);
  return (
    <div className="mx-auto max-w-[56rem]">
      <h2 id="faq-heading" className="text-center text-[2.25rem] font-medium leading-[1.04] tracking-[-0.035em] sm:text-[3.25rem]">
        Frequently Asked Questions
      </h2>
      <div className="mx-auto mt-10 flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-full bg-white p-1" role="tablist" aria-label="Question topics">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => {
              setTab(t);
              setOpen(0);
            }}
            className={`h-10 rounded-full px-4 text-[0.9375rem] transition-colors ${tab === t ? 'bg-[#2f7a4c] text-white' : 'text-ink-2 hover:text-ink'}`}
          >
            {t}
          </button>
        ))}
      </div>
      <ul className="mt-8 space-y-3">
        {FAQ[tab].map(([q, a], i) => {
          const on = open === i;
          return (
            <li key={q} className={`rounded-[1.5rem] transition-colors duration-300 ${on ? 'bg-[#e3efe1]' : 'bg-white'}`}>
              <button
                type="button"
                onClick={() => setOpen(on ? -1 : i)}
                aria-expanded={on}
                className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left text-[1.0625rem] text-ink sm:px-7"
              >
                {q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f1efea]">
                  {on ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </span>
              </button>
              {on && <p className="rise-in max-w-[62ch] px-6 pb-6 text-[1rem] leading-relaxed text-ink-2 sm:px-7">{a}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- Page ---------- */

export default function LandingPage() {
  useEffect(() => {
    document.title = 'MoneyVerse · Learn Money by Living a Year of It';
  }, []);
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const startTo = user ? '/dashboard/personal-finance' : '/signup';
  const startLabel = user ? 'Play your next month' : 'Start your year';
  const navLinks = [
    ['How It Works', '#modules'],
    ['Try a Month', '#month'],
    ['Questions', '#faq'],
  ];

  return (
    <div className="min-h-screen bg-[#f1efea] py-3 sm:py-5">
      <div className="mx-auto max-w-[88rem] space-y-3 sm:space-y-6">
        {/* Hero canvas, with the nav inside it */}
        <Canvas className="!pt-5 sm:!pt-6" aria-labelledby="hero-heading">
          <header className="relative flex items-center justify-between">
            <Logo />
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
              {navLinks.map(([label, href]) => (
                <a key={href} href={href} className="btn btn-ghost btn-sm">
                  {label}
                </a>
              ))}
            </nav>
            <div className="hidden items-center gap-2 md:flex">
              {user ? (
                <Link to="/dashboard" className="btn btn-primary btn-sm">
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-secondary btn-sm">
                    Log in
                  </Link>
                  <Link to="/signup" className="btn btn-primary btn-sm">
                    Sign up
                  </Link>
                </>
              )}
            </div>
            <button
              type="button"
              className="icon-btn md:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            {menuOpen && (
              <div className="absolute inset-x-0 top-14 z-20 flex flex-col gap-1 rounded-[1.5rem] bg-white p-2 shadow-[0_24px_48px_-20px_rgb(22_24_26/0.35)] md:hidden">
                {navLinks.map(([label, href]) => (
                  <a key={href} href={href} onClick={() => setMenuOpen(false)} className="btn btn-ghost justify-start">
                    {label}
                  </a>
                ))}
                {!user && (
                  <Link to="/login" className="btn btn-ghost justify-start">
                    Log in
                  </Link>
                )}
                <Link to={user ? '/dashboard' : '/signup'} className="btn btn-primary mt-1">
                  {user ? 'Dashboard' : 'Sign up'}
                </Link>
              </div>
            )}
          </header>

          <div className="mx-auto mt-16 max-w-[52rem] text-center sm:mt-24">
            <h1 id="hero-heading" className="rise-in text-[2.75rem] font-medium leading-[1] tracking-[-0.045em] sm:text-[4.25rem] lg:text-[5rem]">
              Learn Money by Living a Year of It
            </h1>
            <p className="rise-in mx-auto mt-6 max-w-[40ch] text-[1.125rem] leading-relaxed text-ink-2 [animation-delay:100ms]">
              Live a year on a ₹30,000 salary and run a shop for twelve weeks. The rupees are virtual, and every result comes from your own choices.
            </p>
            <div className="rise-in mt-9 flex flex-wrap justify-center gap-3 [animation-delay:180ms]">
              <Link to={startTo} className="btn btn-primary pr-5">
                {startLabel}
                <span className="chip-arrow">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
              <a href="#month" className="btn btn-secondary">
                Try one month here
              </a>
            </div>
          </div>

          {/* Product composition */}
          <div className="mt-16 grid grid-cols-1 gap-4 sm:mt-20 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)]">
            <div className="grid gap-4">
              <div className="flex items-center gap-4 rounded-[1.5rem] bg-white px-5 py-4">
                <span className="flex -space-x-2" aria-hidden="true">
                  {[Wallet, Building2, BookOpen].map((Icon, i) => (
                    <span key={i} className={`grid h-10 w-10 place-items-center rounded-full ring-2 ring-white ${['bg-[#cfe5cf] text-[#20402a]', 'bg-[#f9d3b0] text-[#5a2f0c]', 'bg-[#dcd6f3] text-[#2f2563]'][i]}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                  ))}
                </span>
                <p className="text-[0.9375rem] leading-snug text-ink">
                  <span className="num font-medium">₹30,000</span> a month, a shop, six lessons
                </p>
              </div>
              <div className="panel-sage relative isolate flex min-h-[15rem] flex-col justify-end overflow-hidden rounded-[1.5rem] p-5 text-[#20402a]">
                <Silk tone="sage" seed={11} strands={110} fold={1.7} className="absolute inset-0 -z-10 h-full w-full" />
                <div className="w-fit max-w-[16rem] rounded-[1.25rem] bg-white/85 p-4 shadow-[0_12px_30px_-18px_rgb(22_24_26/0.4)] backdrop-blur-[6px]">
                  <p className="flex items-center gap-2 text-[0.875rem] font-medium">
                    <Stethoscope className="h-4 w-4 text-loss" /> Month 1
                  </p>
                  <p className="mt-1 text-[0.9375rem] leading-snug">A clinic visit. −₹6,300. The wallet covers it.</p>
                </div>
              </div>
            </div>
            <NetWorthCard />
          </div>
        </Canvas>

        {/* Modules */}
        <Canvas id="modules" aria-labelledby="modules-heading" className="scroll-mt-5">
          <SectionHead id="modules-heading" title="Three Ways to Practise">
            Each one runs on the same rule: you decide, the month or week plays out, and the numbers show you what it did.
          </SectionHead>
          <ul className="mt-14 space-y-4">
            {MODULES.map((m) => {
              const Preview = m.preview;
              return (
                <li key={m.name}>
                  <Link
                    to={user ? `/dashboard/${m.to}` : '/signup'}
                    className="group grid items-center gap-6 rounded-[1.75rem] p-2 transition-colors duration-300 hover:bg-white md:grid-cols-[20rem_1fr_auto] md:gap-10 md:pr-8"
                  >
                    <span className={`flex h-40 items-center justify-center rounded-[1.5rem] px-6 py-5 ${m.tint}`}>
                      <Preview />
                    </span>
                    <span className="block px-3 md:px-0">
                      <span className="block text-[1.75rem] font-medium leading-tight tracking-[-0.025em] sm:text-[2rem]">{m.name}</span>
                      <span className="mt-2 block max-w-[54ch] text-[1rem] leading-relaxed text-ink-2">{m.body}</span>
                    </span>
                    <span className="mx-3 mb-3 grid h-12 w-12 place-items-center rounded-full bg-white text-ink transition-[background-color,color,transform] duration-300 group-hover:translate-x-1 group-hover:bg-ink group-hover:text-white md:m-0" aria-hidden="true">
                      <ArrowRight className="h-5 w-5" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Canvas>

        {/* What a year holds: true numbers only */}
        <Canvas aria-labelledby="holds-heading">
          <SectionHead id="holds-heading" title="What One Run Holds">
            The money you start a run with, before the first surprise lands.
          </SectionHead>
          <ul className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              ['₹3,60,000', 'Salary to manage', 'Twelve months of ₹30,000, and every rupee has to go somewhere.', 'from-[#9fd0a3]'],
              ['₹50,000', 'To open a shop', 'Stock, rent and staff come out of it before the first customer walks in.', 'from-[#f6b27a]'],
              ['18', 'Quiz questions', 'Three for each of the six lessons, 25 XP for every new right answer.', 'from-[#b9adf0]'],
            ].map(([fig, label, text, from]) => (
              <li key={label}>
                <div className={`grid h-56 place-items-center rounded-[1.75rem] bg-gradient-to-b ${from} to-[#f1efea]`}>
                  <span className="num rounded-[1.25rem] bg-white px-6 py-5 text-[2.25rem] font-light tracking-[-0.04em] shadow-[0_12px_30px_-18px_rgb(22_24_26/0.35)] sm:text-[2.5rem]">
                    {fig}
                  </span>
                </div>
                <p className="mt-5 px-1 text-[1.25rem] font-medium tracking-[-0.015em]">{label}</p>
                <p className="mt-1.5 max-w-[36ch] px-1 text-[0.9375rem] leading-relaxed text-ink-2">{text}</p>
              </li>
            ))}
          </ul>
        </Canvas>

        {/* Try a month */}
        <Canvas id="month" className="scroll-mt-5">
          <MonthDemo startTo={startTo} />
        </Canvas>

        {/* Mentor */}
        <Canvas aria-labelledby="mentor-heading" className="!py-0">
          <div className="panel-sage relative isolate overflow-hidden rounded-[1.75rem] px-6 py-20 text-center text-[#20402a] sm:py-28">
            <Silk tone="sage" seed={6} strands={120} fold={1.8} className="absolute inset-0 -z-10 h-full w-full" />
            <h2 id="mentor-heading" className="mx-auto max-w-[16ch] text-[2.5rem] font-medium leading-[1.02] tracking-[-0.04em] sm:text-[4rem]">
              A Mentor That Reads Your Own Months
            </h2>
            <p className="mx-auto mt-5 max-w-[46ch] text-[1.0625rem] leading-relaxed">
              Finish a year, then ask why it went the way it did. The answers quote your own rupees, month by month.
            </p>
            <div className="mx-auto mt-12 flex max-w-[40rem] flex-col gap-3 text-left">
              <p className="ml-auto w-fit max-w-[85%] rounded-[1.25rem] rounded-br-[0.5rem] bg-ink px-5 py-3 text-[0.9375rem] text-white">
                Why did Month 7 go so slowly?
              </p>
              <p className="w-fit max-w-[85%] rounded-[1.25rem] rounded-bl-[0.5rem] bg-white px-5 py-3 text-[0.9375rem] leading-relaxed text-ink">
                <Sparkles className="mr-1.5 inline h-4 w-4 align-[-2px] text-[#2f7a4c]" />
                Prices went up and your spending stayed the same, so only <span className="num font-medium">₹5,683</span> was added that month.
              </p>
            </div>
          </div>
        </Canvas>

        {/* Questions */}
        <Canvas id="faq" aria-labelledby="faq-heading" className="scroll-mt-5">
          <Questions />
        </Canvas>

        {/* Footer */}
        <footer className="mx-3 px-5 pb-6 pt-10 sm:mx-5 sm:px-10 lg:px-16">
          <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              <p className="max-w-[14ch] text-[2.25rem] font-medium leading-[1.04] tracking-[-0.035em] sm:text-[3rem]">
                Start Your Year With <span className="num">₹30,000</span>
              </p>
              <Link to={startTo} className="btn btn-primary mt-8 pr-5">
                {startLabel}
                <span className="chip-arrow">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </div>
            <nav className="grid grid-cols-2 gap-6" aria-label="Footer">
              <div>
                <p className="text-[0.875rem] font-medium text-ink">Practise</p>
                <ul className="mt-4 space-y-3 text-[0.9375rem] text-ink-2">
                  <li><Link className="hover:text-ink" to={user ? '/dashboard/personal-finance' : '/signup'}>Personal Finance</Link></li>
                  <li><Link className="hover:text-ink" to={user ? '/dashboard/business-simulation' : '/signup'}>Run a Shop</Link></li>
                  <li><Link className="hover:text-ink" to={user ? '/dashboard/learning-hub' : '/signup'}>Lessons</Link></li>
                  <li><Link className="hover:text-ink" to={user ? '/dashboard/ai-mentor' : '/signup'}>AI Mentor</Link></li>
                </ul>
              </div>
              <div>
                <p className="text-[0.875rem] font-medium text-ink">MoneyVerse</p>
                <ul className="mt-4 space-y-3 text-[0.9375rem] text-ink-2">
                  <li><a className="hover:text-ink" href="#faq">Questions</a></li>
                  <li><a className="hover:text-ink" href="https://github.com/Parnika1804/moneyverse" target="_blank" rel="noreferrer">Source on GitHub</a></li>
                  {!user && <li><Link className="hover:text-ink" to="/login">Log in</Link></li>}
                </ul>
              </div>
            </nav>
          </div>
          <p className="mt-16 text-[0.8125rem] text-muted">Virtual money only, for learning. Nothing here is financial advice.</p>
        </footer>
      </div>
    </div>
  );
}
