import { calculateLevelFromXp } from './quiz.service.js';

/** XP for playing the simulations, so practice is rewarded, not only quizzes. */
export const PLAY_XP = Object.freeze({ perStep: 10, finishBonus: 50 });

const BADGES = Object.freeze({
  firstYear: { name: 'First Year Finished', description: 'Played all twelve months of a personal finance year.' },
  debtFree: { name: 'Debt-Free Year', description: 'Finished a year owing nothing.' },
  firstShop: { name: 'First Shop Run', description: 'Ran a shop for all twelve weeks.' },
});

/**
 * Works out the XP, level, badges and activity entry for one played month or week.
 * Pure: takes the user's current profile data and returns the fields to write.
 */
export function buildPlayReward({ existing = {}, kind, step, completed, debtAfter = 0, label }) {
  const xpAwarded = PLAY_XP.perStep + (completed ? PLAY_XP.finishBonus : 0);
  const currentXp = typeof existing.xp === 'number' ? existing.xp : 0;
  const nextXp = currentXp + xpAwarded;

  const badges = Array.isArray(existing.badges) ? [...existing.badges] : [];
  const owned = new Set(badges.map((b) => (typeof b === 'string' ? b : b?.name)));
  const newlyEarnedBadges = [];
  const nowIso = new Date().toISOString();
  const earn = (badge) => {
    if (owned.has(badge.name)) return;
    const entry = { ...badge, earnedAt: nowIso };
    badges.push(entry);
    newlyEarnedBadges.push(entry);
    owned.add(badge.name);
  };

  if (completed && kind === 'month') {
    earn(BADGES.firstYear);
    if (debtAfter <= 0) earn(BADGES.debtFree);
  }
  if (completed && kind === 'week') earn(BADGES.firstShop);

  const activities = Array.isArray(existing.recentActivities) ? existing.recentActivities : [];
  const title = completed
    ? `Finished ${label} · +${xpAwarded} XP`
    : `Played ${kind[0].toUpperCase()}${kind.slice(1)} ${step} of ${label} · +${xpAwarded} XP`;

  return {
    xpAwarded,
    newlyEarnedBadges,
    fields: {
      xp: nextXp,
      level: calculateLevelFromXp(nextXp),
      badges,
      recentActivities: [
        { id: `play-${kind}-${step}-${Date.now()}`, type: 'simulation', title, timestamp: nowIso },
        ...activities,
      ].slice(0, 20),
    },
  };
}
