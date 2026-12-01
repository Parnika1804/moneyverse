// Development-only: fills the in-memory preview store with a student who has
// played a bit of everything, using the real services so every number is real.
import fs from 'node:fs/promises';
import { initUserProfile } from '../services/profile.service.js';
import { startPersonalSimulation, stepPersonalSimulation } from '../services/simulation.js';
import { startBusinessSimulation, stepBusinessSimulation } from '../services/businessSimulation.js';
import { submitQuizAttempt } from '../services/quiz.service.js';
import { DEFAULT_LOCAL_LESSONS_PATH } from '../services/storage.js';
import { PREVIEW_USER, backdate } from './previewDb.js';

const CLASSMATES = [
  ['Diya Sharma', 1450],
  ['Kabir Rao', 1200],
  ['Ananya Iyer', 975],
  ['Rohan Gupta', 700],
  ['Meera Nair', 525],
  ['Arjun Singh', 300],
  ['Ishita Bose', 150],
];

export async function seedPreview() {
  const { uid, email, name } = PREVIEW_USER;
  await initUserProfile({ uid, email, displayName: name });

  // Leaderboard classmates
  for (const [displayName, xp] of CLASSMATES) {
    const id = displayName.toLowerCase().replace(/\s+/g, '-');
    await initUserProfile({ uid: id, email: '', displayName });
    const { previewDb } = await import('./previewDb.js');
    await previewDb.collection('users').doc(id).update({ xp, level: Math.floor(xp / 500) + 1 });
  }

  // Lessons: master two, half of a third
  const { lessons } = JSON.parse(await fs.readFile(DEFAULT_LOCAL_LESSONS_PATH, 'utf8'));
  const correct = (lesson) => lesson.questions.map((q) => q.correctIndex);
  await submitQuizAttempt(uid, { lessonId: lessons[0].id, answers: correct(lessons[0]) });
  await submitQuizAttempt(uid, { lessonId: lessons[1].id, answers: correct(lessons[1]) });
  const partial = correct(lessons[2]).map((c, i) => (i === 0 ? c : (c + 1) % 4));
  await submitQuizAttempt(uid, { lessonId: lessons[2].id, answers: partial });

  // A finished personal-finance year
  const finished = await startPersonalSimulation(uid);
  const plan = [
    [20, 18000, 0, 0], [20, 17000, 0, 0], [15, 20000, 10000, 0], [25, 16000, 0, 4000],
    [25, 16000, 0, 4000], [30, 15000, 0, 2500], [20, 19000, 0, 0], [30, 15000, 0, 0],
    [35, 14000, 0, 0], [30, 16000, 0, 0], [25, 18000, 0, 0], [40, 14000, 0, 0],
  ];
  for (const [savingsPercentage, spendingBudget, loanAmount, repayAmount] of plan) {
    try {
      await stepPersonalSimulation(uid, {
        runId: finished.runId, savingsPercentage, spendingBudget, loanAmount, repayAmount,
      });
    } catch (error) {
      await stepPersonalSimulation(uid, {
        runId: finished.runId, savingsPercentage, spendingBudget, loanAmount: 0, repayAmount: 0,
      });
    }
  }
  backdate(`users/${uid}/runs/${finished.runId}`, 3);

  // A finished café quarter
  const cafe = await startBusinessSimulation(uid, { businessType: 'cafe' });
  const weeks = [
    [120, 180, 2000], [100, 190, 1500], [110, 190, 2500], [90, 200, 1000],
    [130, 185, 3000], [100, 195, 1500], [100, 195, 1500], [140, 180, 4000],
    [110, 190, 2000], [90, 200, 1000], [100, 195, 1500], [120, 185, 2500],
  ];
  for (const [restockUnits, sellingPrice, marketingSpend] of weeks) {
    try {
      await stepBusinessSimulation(uid, { runId: cafe.runId, restockUnits, sellingPrice, marketingSpend });
    } catch {
      await stepBusinessSimulation(uid, { runId: cafe.runId, restockUnits: 0, sellingPrice, marketingSpend: 0 });
    }
  }
  backdate(`users/${uid}/businessRuns/${cafe.runId}`, 1);

  console.log('MoneyVerse preview: seeded sample student, runs, lessons and leaderboard.');
}
