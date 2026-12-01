import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { fetchLeaderboard } from '../../lib/api';

export default function LeaderboardCard({ refreshKey = 0, title = 'Leaderboard', subtitle = 'Top 10 by XP', plain = false }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const data = await fetchLeaderboard();
      setEntries(Array.isArray(data?.leaderboard) ? data.leaderboard : []);
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'We couldn’t load the leaderboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load, refreshKey]);

  const topXp = Math.max(1, ...entries.map((e) => e.xp || 0));

  return (
    <section className={plain ? 'panel-lilac relative isolate overflow-hidden rounded-[2rem] p-6 text-[#2f2563] sm:p-10' : 'rounded-[1.75rem] bg-canvas p-6 sm:p-8'}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 className="text-[1.5rem] font-medium tracking-[-0.025em]">{title}</h2>
        {(() => {
          const me = entries.find((e) => e.isCurrentUser);
          const ahead = me ? entries.find((e) => e.rank === me.rank - 1) : null;
          if (!me) return subtitle ? <p className="text-[0.9375rem]">{subtitle}</p> : null;
          return (
            <p className="num text-[0.9375rem]">
              You’re {me.rank === 1 ? 'first' : `No. ${me.rank}`}
              {ahead ? ` · ${(ahead.xp - me.xp).toLocaleString('en-IN')} XP behind ${ahead.displayName.split(' ')[0]}` : ''}
            </p>
          );
        })()}
      </div>

      {error && (
        <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-2xl bg-loss-soft p-3.5 text-[0.875rem] text-loss">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <p className="flex items-center gap-2.5 py-10 text-[0.9375rem] text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-green" /> Loading…
        </p>
      ) : entries.length === 0 ? (
        <p className="py-8 text-[0.9375rem] text-muted">No one has XP yet. Finish a quiz to be first.</p>
      ) : (
        <div className="mt-6 grid gap-10 lg:grid-cols-[auto_1fr] lg:items-end lg:gap-16">
          {/* Podium: top three stand on blocks sized by their XP */}
          <ol className={`flex items-end justify-center gap-3 lg:justify-start ${plain ? "-mb-6 sm:-mb-10" : ""}`} aria-label="Top three">
            {[1, 0, 2].map((idx) => {
              const e = entries[idx];
              if (!e) return null;
              const place = idx + 1;
              const h = [0, 150, 112, 84][place];
              const initials = e.displayName.split(/\s+/).map((w) => w[0]).slice(0, 2).join('');
              return (
                <li key={e.rank} className="flex w-24 flex-col items-center sm:w-28">
                  <span
                    className={`grid h-14 w-14 place-items-center rounded-full text-[1.0625rem] font-medium ${
                      e.isCurrentUser ? 'bg-ink text-white' : place === 1 ? 'bg-amber text-ink' : 'bg-white text-ink'
                    }`}
                  >
                    {initials}
                  </span>
                  <span className="mt-2 max-w-full truncate text-[0.9375rem] text-ink">{e.isCurrentUser ? 'You' : e.displayName.split(' ')[0]}</span>
                  <span className="num text-[0.8125rem] text-[#7a3705]">{e.xp.toLocaleString('en-IN')} XP</span>
                  <span
                    className={`mt-3 flex w-full items-start justify-center rounded-t-[1rem] pt-3 ${
                      place === 1 ? 'bg-amber' : place === 2 ? 'bg-[#f5a868]' : 'bg-[#f8c79d]'
                    }`}
                    style={{ height: `${h}px`, animationDelay: `${200 + place * 120}ms` }}
                  >
                    <span className="figure text-[2rem] leading-none text-ink">{place}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          {/* Everyone else: a race of bars, your bar highlighted */}
          <ol className="space-y-2.5" aria-label="Everyone else">
            {entries.slice(3).map((e, i) => (
              <li key={`${e.rank}-${e.displayName}`} className="grid grid-cols-[1.5rem_6rem_1fr_3.5rem] items-center gap-2.5 text-[0.9375rem] sm:grid-cols-[1.75rem_7.5rem_1fr_4.5rem] sm:gap-3">
                <span className="num">{e.rank}</span>
                <span className={`truncate ${e.isCurrentUser ? 'font-semibold' : ''}`}>
                  {e.isCurrentUser ? 'You' : e.displayName}
                </span>
                <span className="h-3 overflow-hidden rounded-full bg-white/60">
                  <span
                    className={`block h-full rounded-full ${e.isCurrentUser ? 'bg-amber' : 'bg-[#2f2563]/35'}`}
                    style={{ width: `${Math.max(3, (e.xp / topXp) * 100)}%`, animationDelay: `${300 + i * 60}ms` }}
                  />
                </span>
                <span className={`num text-right ${e.isCurrentUser ? 'font-semibold' : ''}`}>{e.xp.toLocaleString('en-IN')}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
