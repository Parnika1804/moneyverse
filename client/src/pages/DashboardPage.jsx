import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Award, BookOpen, Loader2, Receipt, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchBusinessHistory, fetchLeaderboard, fetchLessons, fetchPersonalHistory, fetchProfile, initProfile, peekApiCache } from '../lib/api';
import Silk from '../components/Silk';
import YearStrip from '../components/personal/YearStrip';
import { useCountUp } from '../components/ui';

/*
 * The overview answers one question: what do I do now?
 * Each module keeps its own colour from the landing page (sage: personal finance,
 * apricot: business, lilac: lessons). Green is money gained, red is money lost,
 * orange is XP only.
 */

const XP_PER_LEVEL = 500;
const inr = (n) => `${n < 0 ? '−' : ''}₹${Math.abs(Math.round(n ?? 0)).toLocaleString('en-IN')}`;

function when(ts) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** Large, light rupee figure: the student's own number is the hero. */
function Figure({ value, className = '' }) {
  const shown = useCountUp(value ?? 0);
  return (
    <p className={`num font-light leading-none tracking-[-0.04em] ${className}`} aria-label={inr(value)}>
      <span aria-hidden="true">{inr(shown)}</span>
    </p>
  );
}

/** A module panel: soft silk ground in the module's colour. */
function ModulePanel({ tone, seed, className = '', children, labelledBy, silk = false }) {
  const surface = { sage: 'panel-sage', apricot: 'panel-apricot', lilac: 'panel-lilac' }[tone];
  return (
    <section
      aria-labelledby={labelledBy}
      className={`${surface} relative isolate flex flex-col overflow-hidden rounded-[1.75rem] p-6 sm:p-8 ${className}`}
    >
      {silk && <Silk tone={tone} seed={seed} strands={90} fold={1.3} className="absolute inset-0 -z-10 h-full w-full opacity-80" />}
      {children}
    </section>
  );
}

function Segments({ total, done, doneClass, currentClass, restClass, label }) {
  return (
    <div className="flex gap-1.5" role="img" aria-label={label}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 flex-1 rounded-full ${i < done ? doneClass : i === done ? currentClass : restClass}`}
          style={{ animationDelay: `${200 + i * 45}ms` }}
        />
      ))}
    </div>
  );
}

function GoButton({ to, children }) {
  return (
    <Link to={to} className="btn btn-primary pr-5">
      {children}
      <span className="chip-arrow">
        <ArrowRight className="h-4 w-4" />
      </span>
    </Link>
  );
}

/* ---------- Personal finance: the next month, or a new year ---------- */

function YearPanel({ live, best }) {
  const ink = 'text-[#20402a]';
  const soft = 'text-[#20402a]';

  if (live) {
    const s = live.state || {};
    const total = live.durationMonths ?? s.durationMonths ?? 12;
    const month = s.month ?? 1;
    return (
      <ModulePanel tone="sage" seed={4} silk labelledBy="year-heading" className="lg:p-10">
        <div className="flex items-start justify-between gap-4">
          <h2 id="year-heading" className={`text-[1.5rem] font-medium leading-tight tracking-[-0.02em] sm:text-[1.75rem] ${ink}`}>
            Month {month} of Your Year
          </h2>
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <Figure value={s.wallet} className={`text-[3.5rem] sm:text-[6rem] ${ink}`} />
            <p className={`num mt-3 text-[1rem] ${soft}`}>
              in your wallet · {inr(s.savings)} saved ·{' '}
              {s.debt > 0 ? <span className="text-[#8a2a16]">owes {inr(s.debt)}</span> : 'no debt'}
            </p>
          </div>
          <GoButton to="/dashboard/personal-finance">Play Month {month}</GoButton>
        </div>

        <div className="mt-8 sm:mt-10">
          <YearStrip history={live.history || []} total={total} next={month} />
        </div>
      </ModulePanel>
    );
  }

  return (
    <ModulePanel tone="sage" seed={4} silk labelledBy="year-heading" className="lg:p-10">
      <h2 id="year-heading" className={`text-[1.5rem] font-medium leading-tight tracking-[-0.02em] sm:text-[1.75rem] ${ink}`}>
        {best ? 'Play Another Year' : 'Start Your First Year'}
      </h2>
      <p className={`mt-3 max-w-[40ch] text-[1rem] leading-relaxed ${soft}`}>
        {best
          ? `Twelve months on ₹30,000 a month. Your best so far ended at ${inr(best.state?.netWorth)}.`
          : 'Twelve months on ₹30,000 a month.'}
      </p>
      <div className="mt-8">
        <GoButton to="/dashboard/personal-finance">{best ? 'Start a new year' : 'Start a year'}</GoButton>
      </div>
      {best?.history?.length > 0 && (
        <div className="mt-10">
          <YearStrip history={best.history} total={best.durationMonths ?? 12} />
        </div>
      )}
    </ModulePanel>
  );
}

/* ---------- Business: the shop that's open, or the last one ---------- */

function ShopPanel({ live, last }) {
  const ink = 'text-[#5a2f0c]';
  const soft = 'text-[#5a2f0c]';

  if (live) {
    const s = live.state || {};
    const total = live.durationWeeks ?? s.durationWeeks ?? 12;
    const week = s.week ?? 1;
    return (
      <ModulePanel tone="apricot" seed={7} labelledBy="shop-heading">
        <h2 id="shop-heading" className={`text-[1.25rem] font-medium leading-tight tracking-[-0.02em] ${ink}`}>
          {live.businessName || 'Your Shop'}, Week {week}
        </h2>
        <div className="mt-8">
          <Figure value={s.remainingCash} className={`text-[2.5rem] sm:text-[2.75rem] ${ink}`} />
          <p className={`num mt-3 text-[1rem] ${soft}`}>cash in the till · {s.inventory ?? 0} units in stock</p>
        </div>
        <div className="mt-8 sm:mt-auto sm:pt-10">
          <YearStrip kind="business" history={live.history || []} total={total} next={week} cols={6} />
          <div className="mt-6">
            <GoButton to="/dashboard/business-simulation">Play Week {week}</GoButton>
          </div>
        </div>
      </ModulePanel>
    );
  }

  if (last) {
    const weeks = (last.history || []).map((w) => w.breakdown?.profit ?? 0);
    const peak = Math.max(1, ...weeks.map(Math.abs));
    const profit = last.state?.totalProfit ?? 0;
    return (
      <ModulePanel tone="apricot" seed={7} labelledBy="shop-heading">
        <h2 id="shop-heading" className={`text-[1.25rem] font-medium leading-tight tracking-[-0.02em] ${ink}`}>
          Your Last {last.businessName || 'Shop'}
        </h2>
        <div className="mt-8">
          <Figure value={profit} className={`text-[2.5rem] sm:text-[2.75rem] ${ink}`} />
          <p className={`mt-3 text-[1rem] ${soft}`}>
            {profit >= 0 ? 'profit' : 'loss'} over {weeks.length || 12} weeks · grade {last.grade || '—'}
          </p>
        </div>
        {weeks.length > 1 && (
          <div className="mt-8 flex min-h-[7rem] flex-1 flex-col">
            <p className={`num text-[0.875rem] ${soft}`}>
              Best week: Week {weeks.indexOf(Math.max(...weeks)) + 1}, {inr(Math.max(...weeks))}
            </p>
            <div
              className="mt-3 flex flex-1 items-stretch gap-1"
              role="img"
              aria-label={`Profit each week, from ${inr(Math.min(...weeks))} to ${inr(Math.max(...weeks))}`}
            >
              {weeks.map((p, i) => {
                const top = p === Math.max(...weeks);
                return (
                  <div key={i} className="flex flex-1 flex-col">
                    <div className="flex flex-[3] items-end">
                      {p >= 0 && (
                        <div
                          className={`w-full rounded-t-[4px] ${top ? 'bg-green-deep' : 'bg-green-deep/55'}`}
                          style={{ height: `${Math.max(4, (p / peak) * 100)}%`, animationDelay: `${150 + i * 50}ms` }}
                        />
                      )}
                    </div>
                    <div className="h-px bg-[#5a2f0c]/30" />
                    <div className="flex flex-1 items-start">
                      {p < 0 && <div className="w-full rounded-b-[4px] bg-loss" style={{ height: `${(-p / peak) * 100}%` }} />}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className={`num mt-2 flex justify-between text-[0.75rem] ${soft}`}>
              <span>Week 1</span>
              <span>Week {weeks.length}</span>
            </div>
          </div>
        )}
        <div className="mt-8">
          <GoButton to="/dashboard/business-simulation">Open another shop</GoButton>
        </div>
      </ModulePanel>
    );
  }

  return (
    <ModulePanel tone="apricot" seed={7} labelledBy="shop-heading">
      <h2 id="shop-heading" className={`text-[1.25rem] font-medium leading-tight tracking-[-0.02em] ${ink}`}>
        Open a Shop
      </h2>
      <p className={`mt-3 max-w-[34ch] text-[1rem] leading-relaxed ${soft}`}>
        ₹50,000. Twelve weeks.
      </p>
      <div className="mt-8 sm:mt-auto sm:pt-10">
        <GoButton to="/dashboard/business-simulation">Pick a shop</GoButton>
      </div>
    </ModulePanel>
  );
}

/* ---------- Best year: the student's own story, in green ---------- */

function storyOf(run) {
  const history = run.history || [];
  const interest = history.reduce((sum, m) => sum + (m.breakdown?.interestAccrued || 0), 0);
  const months = history.filter((m) => (m.breakdown?.interestAccrued || 0) > 0).length;
  const debt = run.state?.debt ?? 0;
  if (interest <= 0) return 'You never paid a rupee of interest.';
  return `Interest cost you ${inr(interest)} across ${months} month${months === 1 ? '' : 's'}${
    debt > 0 ? `, and ${inr(debt)} was still owed at the end` : ''
  }.`;
}

function YearChart({ months }) {
  const [hover, setHover] = useState(months.length - 1);
  const [hovering, setHovering] = useState(false);
  const W = 560;
  const H = 210;
  const all = months.flatMap((m) => [m.netWorth, m.savings]);
  const min = Math.min(...all, 0);
  const max = Math.max(...all, 1);
  const x = (i) => 8 + (i / Math.max(1, months.length - 1)) * (W - 16);
  const y = (v) => H - 6 - ((v - min) / (max - min || 1)) * (H - 24);
  const line = (key) => months.map((m, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(m[key]).toFixed(1)}`).join(' ');
  const h = months[hover];

  return (
    <div>
      {/* One slot: the legend at rest, that month's numbers while you point at the chart */}
      <div className="flex h-6 items-center text-[0.875rem]">
        <p className={`num text-ink-2 ${hovering ? '' : 'hidden'}`} aria-live="polite">
          Month {h.month}: <span className="text-ink">{inr(h.netWorth)}</span> net worth ·{' '}
          <span className="text-ink">{inr(h.savings)}</span> saved
        </p>
        <p className={`flex items-center gap-4 text-muted ${hovering ? 'hidden' : ''}`}>
          <span className="inline-flex items-center gap-1.5">
            <i className="h-0.5 w-4 rounded-full bg-green" aria-hidden="true" /> Net worth
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="h-0.5 w-4 rounded-full bg-[#9fc39a]" aria-hidden="true" /> Savings
          </span>
        </p>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-4 h-auto w-full overflow-visible"
        role="img"
        aria-label={`Net worth over ${months.length} months, from ${inr(months[0].netWorth)} to ${inr(months.at(-1).netWorth)}`}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => {
          setHover(months.length - 1);
          setHovering(false);
        }}
      >
        <defs>
          <linearGradient id="by-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#2f7a4c" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#2f7a4c" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="#ebe9e4" strokeDasharray="3 5" />
        ))}
        <path d={`${line('netWorth')} L${x(months.length - 1)} ${H} L${x(0)} ${H} Z`} fill="url(#by-area)" />
        <path d={line('savings')} pathLength="1" className="draw-line" fill="none" stroke="#9fc39a" strokeWidth="2" strokeLinejoin="round" />
        <path d={line('netWorth')} pathLength="1" className="draw-line" fill="none" stroke="#2f7a4c" strokeWidth="2.5" strokeLinejoin="round" />
        <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="#16181a" strokeOpacity="0.12" />
        <circle cx={x(hover)} cy={y(h.netWorth)} r="6" fill="#fff" stroke="#2f7a4c" strokeWidth="2.5" />
        {months.map((m, i) => (
          <rect
            key={i}
            x={x(i) - W / months.length / 2}
            y="0"
            width={W / months.length}
            height={H}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>
      <div className="num mt-2 flex justify-between text-[0.8125rem] text-muted">
        <span>Month 1</span>
        <span>Month {months.at(-1).month}</span>
      </div>
    </div>
  );
}

function BestYearCard({ run }) {
  const months = (run?.history || []).map((m) => ({
    month: m.month,
    netWorth: m.breakdown?.netWorth ?? 0,
    savings: m.breakdown?.endingSavings ?? 0,
  }));

  if (!run || months.length < 2) {
    return (
      <section aria-labelledby="best-heading" className="px-1 py-2 sm:px-2">
        <h2 id="best-heading" className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
          Your Best Year
        </h2>
        <p className="mt-2 max-w-[44ch] text-[0.9375rem] text-muted">
          Play two months to see it here.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="best-heading" className="flex w-full flex-col rounded-[1.75rem] bg-white p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 id="best-heading" className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
            Your Best Year
          </h2>
          <p className="mt-1 max-w-[46ch] text-[0.9375rem] text-ink-2">{storyOf(run)}</p>
        </div>
        <div className="sm:text-right">
          <Figure value={run.state?.netWorth} className="text-[2.25rem] text-ink" />
          <p className="mt-2 text-[0.875rem] text-muted">
            net worth · grade <span className="text-green-deep">{run.grade || '—'}</span>
          </p>
        </div>
      </div>

      <div className="mt-8">
        <YearChart months={months} />
      </div>
      <div className="mt-4">
        <YearStrip history={run.history || []} total={months.length} size="sm" />
      </div>

      <div className="mt-auto pt-8">
        <Link to="/dashboard/ai-mentor" className="btn btn-secondary">
          <Sparkles className="h-4 w-4 text-green" />
          Ask which month mattered most
        </Link>
      </div>
    </section>
  );
}

/* ---------- Lessons: level, XP (orange) and standing ---------- */

function LearningPanel({ lessons = [], entries, badges = [] }) {
  const ink = 'text-[#2f2563]';
  // Same rule as the Lessons page: mastered means every quiz question answered right.
  const mastered = (l) => (l.progress?.bestScore ?? 0) >= (l.progress?.totalQuestions ?? l.questions?.length ?? 3);
  const done = lessons.filter(mastered).length;
  const next = lessons.find((l) => !mastered(l));
  const me = entries.find((e) => e.isCurrentUser);
  const ahead = me ? entries.find((e) => e.rank === me.rank - 1) : null;
  const ord = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0] || 'th'}`;

  return (
    <ModulePanel tone="lilac" seed={2} labelledBy="learn-heading" className={ink}>
      <h2 id="learn-heading" className="text-[1.25rem] font-medium leading-tight tracking-[-0.02em]">
        {lessons.length ? `${done} of ${lessons.length} Lessons Mastered` : 'Lessons'}
      </h2>
      {lessons.length > 0 && (
        <ol className="mt-5 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${lessons.length}, 1fr)` }} aria-hidden="true">
          {lessons.map((l) => (
            <li
              key={l.id}
              className={`h-2 rounded-full ${mastered(l) ? 'bg-green' : l.id === next?.id ? 'bg-lilac-deep' : 'bg-white/65'}`}
            />
          ))}
        </ol>
      )}
      {next && (
        <p className="mt-5 text-[1rem]">
          Next up: <span className="font-medium">{next.title}</span>
        </p>
      )}

      {me && (
        <p className="mt-8 sm:mt-auto sm:pt-8">
          <span className="figure block text-[3rem] leading-none tracking-[-0.04em]">{ord(me.rank)}</span>
          <span className="num mt-2 block text-[0.9375rem]">
            {ahead
              ? `on the leaderboard · ${(ahead.xp - me.xp).toLocaleString('en-IN')} XP behind ${ahead.displayName.split(' ')[0]}`
              : 'on the leaderboard · nobody ahead of you'}
          </span>
        </p>
      )}

      {badges.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2" aria-label="Your badges">
          {badges.map((b) => {
            const name = typeof b === 'string' ? b : b?.name;
            return (
              <li
                key={name}
                title={typeof b === 'object' ? b?.description : undefined}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 text-[0.8125rem]"
              >
                <Award className="h-3.5 w-3.5 text-amber-deep" />
                {name}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        <GoButton to="/dashboard/learning-hub">{next ? 'Next lesson' : 'Review lessons'}</GoButton>
        <Link to="/dashboard/learning-hub#leaderboard" className="text-[0.9375rem] underline-offset-4 hover:underline">
          Leaderboard
        </Link>
      </div>
    </ModulePanel>
  );
}

/* ---------- Recent activity: a timeline ---------- */

function ActivityRow({ item, i }) {
  const title = typeof item === 'string' ? item : item?.title || 'Activity';
  const quiz = /quiz/i.test(title);
  const xpMatch = title.match(/\+(\d+)\s*XP/);
  const clean = title.replace(/\s*·\s*\+\d+\s*XP/, '').replace(/^Completed /, '');
  return (
    <li className="relative flex gap-5 pb-7 last:pb-0" style={{ animationDelay: `${150 + i * 60}ms` }}>
      <span
        className={`relative z-10 mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border-4 border-[#f1efea] ${
          quiz ? 'bg-lilac text-lilac-deep' : 'bg-green-soft text-green-deep'
        }`}
      >
        {quiz ? <BookOpen className="h-3.5 w-3.5" /> : <Receipt className="h-3.5 w-3.5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="num block text-[0.8125rem] text-muted">{when(item?.timestamp)}</span>
        <span className="mt-0.5 block text-[1rem] leading-snug text-ink">{clean}</span>
      </span>
      {xpMatch && (
        <span className="num shrink-0 self-center text-[1.125rem] text-amber-deep">
          +{xpMatch[1]} <span className="text-[0.8125rem]">XP</span>
        </span>
      )}
    </li>
  );
}

function ActivityCard({ activities }) {
  return (
    <section aria-labelledby="activity-heading" className="open-section">
      <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
        <div>
          <h2 id="activity-heading" className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
            Recently
          </h2>
          {(() => {
            const xp = activities.reduce((sum, a) => {
              const t = typeof a === 'string' ? a : a?.title || '';
              const m = t.match(/\+(\d+)\s*XP/);
              return sum + (m ? Number(m[1]) : 0);
            }, 0);
            return xp > 0 ? (
              <p className="mt-5">
                <span className="figure block text-[3rem] leading-none tracking-[-0.04em] text-amber-deep">+{xp}</span>
                <span className="mt-2 block text-[0.9375rem] text-ink-2">XP from these {activities.length} moves</span>
              </p>
            ) : null;
          })()}
        </div>
        {activities.length === 0 ? (
          <p className="text-[0.9375rem] text-muted">Finish a quiz or a month and it shows up here.</p>
        ) : (
          <ol className="relative max-w-2xl">
            <span className="absolute bottom-3 left-[1.03rem] top-3 w-[2px] bg-line-strong" aria-hidden="true" />
            {activities.map((item, i) => (
              <ActivityRow key={item?.id || i} item={item} i={i} />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

/* ---------- Page ---------- */

export default function DashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(() => peekApiCache('/profile')?.profile || null);
  const [personalRuns, setPersonalRuns] = useState(() => peekApiCache('/personal/history')?.runs || []);
  const [businessRuns, setBusinessRuns] = useState(() => peekApiCache('/business/history')?.runs || []);
  const [leaders, setLeaders] = useState(() => peekApiCache('/leaderboard')?.leaderboard || []);
  const [lessons, setLessons] = useState(() => peekApiCache('/content/lessons')?.lessons || []);
  const [loading, setLoading] = useState(() => !peekApiCache('/profile'));
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!peekApiCache('/profile')) setLoading(true);
    setError('');
    const [prof, p, b, l, ls] = await Promise.allSettled([
      fetchProfile(),
      fetchPersonalHistory(),
      fetchBusinessHistory(),
      fetchLeaderboard(),
      fetchLessons(),
    ]);
    if (prof.status === 'fulfilled') {
      setProfile(prof.value?.profile || null);
    } else {
      const err = prof.reason;
      if (err?.response?.status === 404) {
        try {
          const initialized = await initProfile({ displayName: user?.displayName || '' });
          setProfile(initialized.profile);
        } catch (initErr) {
          setError(initErr?.response?.data?.error || initErr?.message || 'We couldn’t set up your profile.');
        }
      } else {
        setError(err?.response?.data?.error || err?.message || 'We couldn’t load your profile.');
      }
    }
    if (p.status === 'fulfilled') setPersonalRuns(p.value?.runs || []);
    if (b.status === 'fulfilled') setBusinessRuns(b.value?.runs || []);
    if (l.status === 'fulfilled') setLeaders(l.value?.leaderboard || []);
    if (ls.status === 'fulfilled') setLessons(ls.value?.lessons || []);
    setLoading(false);
  }, [user?.displayName]);

  useEffect(() => {
    load();
  }, [load]);

  const bestYear = useMemo(
    () =>
      [...personalRuns]
        .filter((r) => (r.history?.length ?? 0) >= 2)
        .sort((a, b) => (b.state?.netWorth ?? 0) - (a.state?.netWorth ?? 0))[0] || null,
    [personalRuns],
  );
  // Merge runs of "Played week 9 / 10 / 11 of your café" into one line with the XP added up.
  const activities = useMemo(() => {
    const raw = Array.isArray(profile?.recentActivities) ? profile.recentActivities : [];
    const out = [];
    for (const item of raw) {
      const title = typeof item === 'string' ? item : item?.title || '';
      const m = title.match(/^(?:Completed )?Played (week|month) (\d+) of (.+?)(?:\s*·\s*\+(\d+)\s*XP)?$/i);
      const last = out.at(-1);
      if (m && last?.group && last.group.unit === m[1].toLowerCase() && last.group.of === m[3]) {
        last.group.from = Math.min(last.group.from, Number(m[2]));
        last.group.to = Math.max(last.group.to, Number(m[2]));
        last.group.xp += Number(m[4] || 0);
        continue;
      }
      out.push(m ? { ...((typeof item === 'object' && item) || {}), group: { unit: m[1].toLowerCase(), of: m[3], from: Number(m[2]), to: Number(m[2]), xp: Number(m[4] || 0) } } : item);
    }
    return out.slice(0, 5).map((it) => {
      if (!it?.group) return it;
      const g = it.group;
      const Unit = g.unit[0].toUpperCase() + g.unit.slice(1);
      const span = g.from === g.to ? `${Unit} ${g.from}` : `${Unit}s ${g.from}–${g.to}`;
      return { ...it, title: `Played ${span} of ${g.of}${g.xp ? ` · +${g.xp} XP` : ''}` };
    });
  }, [profile]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-muted">
        <Loader2 className="h-5 w-5 animate-spin text-green" /> Loading your overview…
      </div>
    );
  }

  const livePersonal = personalRuns.find((r) => !r.completed) || null;
  const liveShop = businessRuns.find((r) => !r.completed) || null;
  const lastShop = businessRuns.find((r) => r.completed) || null;

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Overview</h1>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-[1.25rem] bg-loss-soft p-4 text-[0.9375rem] text-loss">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {error}{' '}
            <button type="button" onClick={load} className="font-medium underline">
              Try again
            </button>
          </p>
        </div>
      )}

      <YearPanel live={livePersonal} best={bestYear} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex md:col-span-2 xl:col-span-1">
          <BestYearCard run={bestYear} />
        </div>
        <ShopPanel live={liveShop} last={lastShop} />
        <LearningPanel lessons={lessons} entries={leaders} badges={profile?.badges || []} />
      </div>

      <ActivityCard activities={activities} />
    </div>
  );
}
