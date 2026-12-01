import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Landmark,
  Lightbulb,
  Loader2,
  Receipt,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Trophy,
  Wallet,
  XCircle,
} from 'lucide-react';
import { fetchLessons, fetchProfile, peekApiCache, submitLessonQuiz } from '../lib/api';
import Silk from '../components/Silk';
import LeaderboardCard from '../components/learning/LeaderboardCard';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const LESSON_ICON_MAP = {
  banking: Landmark,
  budgeting: Wallet,
  'loans-and-interest': CreditCard,
  taxation: Receipt,
  entrepreneurship: Briefcase,
  inflation: TrendingUp,
};

function extractApiError(err, fallback) {
  return err?.response?.data?.error || err?.message || fallback;
}

/** Split a lesson paragraph into its sentences, so each idea gets its own line. */
function sentencesOf(text = '') {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z₹])/)
    .map((t) => t.trim())
    .filter(Boolean);
}

const RUPEES = /(₹\s?\d[\d,]*(?:\.\d+)?)/g;

/** Text with every rupee amount set in figures, so the numbers stand out of the sentence. */
function RupeeText({ text, className = 'text-green-deep' }) {
  return text.split(RUPEES).map((part, i) =>
    i % 2 ? (
      <span key={i} className={`num font-medium ${className}`}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** A thin bar under the top of the window that fills as you read down the lesson. */
function ReadingProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, []);
  return (
    <div className="fixed inset-x-0 top-0 z-40 h-1 bg-transparent" aria-hidden="true">
      <div className="h-full origin-left bg-lilac-deep" style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}

/**
 * The six lessons as chapters side by side. One is open (the next one, by default);
 * the rest stand as narrow spines with their title running up the side. Mastered
 * chapters turn sage, the open one is lilac.
 */
function Chapters({ lessons, mastered, nextId, onOpen }) {
  const [openId, setOpenId] = useState(nextId);
  useEffect(() => setOpenId(nextId), [nextId]);

  return (
    <ol className="flex flex-col gap-2 lg:h-[34rem] lg:flex-row" aria-label="Your lessons">
      {lessons.map((lesson, i) => {
        const Icon = LESSON_ICON_MAP[lesson.id] || BookOpen;
        const done = mastered(lesson);
        const open = lesson.id === openId;
        const best = lesson.progress?.bestScore ?? 0;
        const total = lesson.progress?.totalQuestions ?? lesson.questions?.length ?? 3;
        const surface = open
          ? 'panel-lilac text-[#2f2563]'
          : done
            ? 'bg-[#cfe5cf] text-[#20402a] hover:bg-[#c3dec3]'
            : 'bg-white text-ink hover:bg-[#faf9f6]';
        return (
          <li
            key={lesson.id}
            className={`relative isolate overflow-hidden rounded-[1.75rem] transition-[flex-grow,background-color] duration-500 ease-[var(--ease-out-expo)] ${surface} ${
              open ? 'lg:flex-[5]' : 'lg:flex-[1]'
            } lg:min-w-0`}
          >
            {open && <Silk tone="lilac" seed={(i + 3) * 5} strands={80} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-75" />}
            {open ? (
              <div className="flex h-full flex-col p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <span className="figure text-[3.5rem] leading-[0.85] tracking-[-0.04em]">{i + 1}</span>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-white/75">
                    {done ? <CheckCircle2 className="h-5 w-5 text-green-deep" /> : <Icon className="h-5 w-5" />}
                  </span>
                </div>
                <h2 className="mt-6 max-w-[16ch] text-[2.25rem] font-normal leading-[1.02] tracking-[-0.035em] sm:text-[2.75rem]">{lesson.title}</h2>
                <p className="mt-3 max-w-[48ch] text-[1rem] leading-relaxed">{lesson.description}</p>
                <p className="num mt-4 text-[0.9375rem]">
                  {`${lesson.estimatedMinutes} min · ${lesson.difficulty} · `}
                  <span className="text-amber-deep">{`${lesson.progress?.xpAwarded ?? 0}/${lesson.maxXp} XP`}</span>
                </p>

                {Array.isArray(lesson.questions) && lesson.questions.length > 0 && (
                  <ol className="mt-6 space-y-2.5 lg:max-w-[54ch]" aria-label={`Quiz, ${best} of ${total} right so far`}>
                    {lesson.questions.slice(0, 3).map((q, k) => (
                      <li key={q.id || k} className="flex items-start gap-3 text-[0.9375rem] leading-snug">
                        <span
                          className={`num mt-px grid h-6 w-6 shrink-0 place-items-center rounded-full text-[0.75rem] ${
                            k < best ? 'bg-amber text-ink' : 'bg-white/80'
                          }`}
                          aria-label={k < best ? 'answered right' : 'not yet'}
                        >
                          {k < best ? <CheckCircle2 className="h-3.5 w-3.5" /> : k + 1}
                        </span>
                        <span className="line-clamp-2">{q.question}</span>
                      </li>
                    ))}
                  </ol>
                )}

                <div className="mt-8 lg:mt-auto lg:pt-6">
                  <button type="button" onClick={() => onOpen(lesson)} className="btn btn-primary pr-5">
                    {done ? 'Read it again' : best > 0 ? 'Finish this lesson' : 'Start lesson'}
                    <span className="chip-arrow">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setOpenId(lesson.id)}
                aria-expanded="false"
                aria-label={`${lesson.title}${done ? ', mastered' : ''}. Show this lesson`}
                className="flex h-full w-full items-center gap-4 px-5 py-4 text-left lg:flex-col lg:items-start lg:justify-between lg:px-0 lg:py-6"
              >
                <span className="figure text-[1.75rem] leading-none tracking-[-0.03em] lg:self-center">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-[1.0625rem] lg:hidden">{lesson.title}</span>
                <span className="hidden whitespace-nowrap text-[1.0625rem] [writing-mode:vertical-rl] lg:inline-block lg:rotate-180 lg:self-center">
                  {lesson.title}
                </span>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/70 lg:self-center" aria-hidden="true">
                  {done ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </span>
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function LearningHubPage() {
  const [lessons, setLessons] = useState(() => {
    const cached = peekApiCache('/content/lessons');
    return Array.isArray(cached?.lessons) ? cached.lessons : [];
  });
  const [contentSource, setContentSource] = useState(() => peekApiCache('/content/lessons')?.source || '');
  const [loading, setLoading] = useState(() => !peekApiCache('/content/lessons'));
  const [error, setError] = useState('');

  // Live backend profile XP & Level (never calculated on frontend)
  const [userXp, setUserXp] = useState(() => peekApiCache('/profile')?.profile?.xp ?? null);
  const [userLevel, setUserLevel] = useState(() => peekApiCache('/profile')?.profile?.level ?? null);
  const [leaderboardRefreshKey, setLeaderboardRefreshKey] = useState(0);

  // Active lesson + quiz interaction state
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [quizResponse, setQuizResponse] = useState(null);

  const submitLockRef = useRef(false);

  const loadLearningHub = useCallback(async () => {
    if (!peekApiCache('/content/lessons')) setLoading(true);
    setError('');
    try {
      const [lessonsData, profileData] = await Promise.all([
        fetchLessons(),
        fetchProfile().catch(() => null),
      ]);

      setLessons(Array.isArray(lessonsData?.lessons) ? lessonsData.lessons : []);
      setContentSource(lessonsData?.source || '');

      if (profileData?.profile) {
        setUserXp(profileData.profile.xp);
        setUserLevel(profileData.profile.level);
      }
    } catch (err) {
      setError(extractApiError(err, 'We couldn’t load the lessons. Check your connection and refresh.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLearningHub();
  }, [loadLearningHub]);

  const activeLesson = selectedLessonId
    ? lessons.find((item) => item.id === selectedLessonId) || null
    : null;

  function openLesson(lesson) {
    setSelectedLessonId(lesson.id);
    setSelectedAnswers(new Array(lesson.questions.length).fill(null));
    setSubmitError('');
    setQuizResponse(null);
    window.scrollTo({ top: 0 });
  }

  function closeLesson() {
    setSelectedLessonId(null);
    setSelectedAnswers([]);
    setSubmitError('');
    setQuizResponse(null);
  }

  function handleSelectOption(questionIndex, optionIndex) {
    if (submitting || quizResponse) return;
    setSelectedAnswers((prev) => {
      const next = [...prev];
      next[questionIndex] = optionIndex;
      return next;
    });
    setSubmitError('');
  }

  function handleRetakeQuiz() {
    if (!activeLesson) return;
    setSelectedAnswers(new Array(activeLesson.questions.length).fill(null));
    setSubmitError('');
    setQuizResponse(null);
  }

  async function handleSubmitQuiz(event) {
    event.preventDefault();
    if (!activeLesson || submitLockRef.current || submitting) return;

    if (selectedAnswers.some((ans) => ans === null || ans === undefined)) {
      setSubmitError('Please select an answer for all 3 questions before submitting.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError('');

    try {
      const data = await submitLessonQuiz({
        lessonId: activeLesson.id,
        answers: selectedAnswers,
      });

      setQuizResponse(data);

      // Update displayed XP & Level strictly from backend response
      if (typeof data.totalUserXp === 'number') {
        setUserXp(data.totalUserXp);
      }
      if (typeof data.level === 'number') {
        setUserLevel(data.level);
      }

      // Refresh lessons progress & leaderboard directly from backend
      setLeaderboardRefreshKey((prev) => prev + 1);
      const refreshed = await fetchLessons().catch(() => null);
      if (Array.isArray(refreshed?.lessons)) {
        setLessons(refreshed.lessons);
      }
    } catch (err) {
      setSubmitError(extractApiError(err, 'Failed to submit quiz answers.'));
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  }

  const completedLessonsCount = lessons.filter((l) => l.progress?.completed).length;

  // ==========================================
  // INTERACTIVE LESSON & QUIZ VIEW
  // ==========================================
  if (activeLesson) {
    const LessonIcon = LESSON_ICON_MAP[activeLesson.id] || BookOpen;
    const currentIndex = lessons.findIndex((l) => l.id === activeLesson.id);
    const nextLesson =
      currentIndex >= 0 && currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;
    const allAnswered =
      selectedAnswers.length === activeLesson.questions.length &&
      selectedAnswers.every((ans) => ans !== null && ans !== undefined);

    return (
      <div className="mx-auto max-w-[52rem] space-y-6">
        <ReadingProgress />
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <button type="button" onClick={closeLesson} className="btn btn-ghost -ml-3">
            <ArrowLeft className="h-4 w-4" />
            All lessons
          </button>
          <ol className="flex items-center gap-1.5" aria-label={`Lesson ${currentIndex + 1} of ${lessons.length}`}>
            {lessons.map((l, i) => (
              <li
                key={l.id}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === currentIndex ? 'w-8 bg-lilac-deep' : (l.progress?.bestScore ?? 0) >= (l.progress?.totalQuestions ?? l.questions?.length ?? 3) ? 'w-3 bg-green' : 'w-3 bg-ink/15'
                }`}
                title={l.title}
              />
            ))}
            <span className="num ml-2 text-[0.875rem] text-muted">
              {currentIndex + 1} of {lessons.length}
            </span>
          </ol>
        </div>

        {/* Title block in the lessons colour */}
        <header className="panel-lilac relative isolate overflow-hidden rounded-[2rem] px-6 py-8 text-[#2f2563] sm:px-10 sm:py-10">
          <Silk tone="lilac" seed={(currentIndex + 3) * 3} strands={90} fold={1.4} className="absolute inset-0 -z-10 h-full w-full opacity-80" />
          <h1 className="text-[2.5rem] font-medium leading-[1.02] tracking-[-0.04em] sm:text-[3.5rem]">{activeLesson.title}</h1>
          <p className="mt-4 max-w-[52ch] text-[1.125rem] leading-relaxed">{activeLesson.description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            <span className="flex flex-wrap items-center gap-x-2 text-[0.9375rem]">
              <LessonIcon className="h-4 w-4" />
              <span className="num">{`${activeLesson.category} · ${activeLesson.difficulty} · ${activeLesson.estimatedMinutes} min`}</span>
            </span>
            <span className="num rounded-full bg-white/75 px-3.5 py-1.5 text-[0.875rem] text-amber-deep">
              {activeLesson.progress?.xpAwarded ?? 0} / {activeLesson.maxXp} XP
            </span>
            {(activeLesson.progress?.bestScore ?? 0) >= (activeLesson.progress?.totalQuestions ?? activeLesson.questions?.length ?? 3) && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3.5 py-1.5 text-[0.875rem] text-green-deep">
                <CheckCircle2 className="h-4 w-4" /> Mastered
              </span>
            )}
          </div>
        </header>

        {/* The idea, one sentence per step */}
        <section aria-label="The idea" className="px-1 pt-4 sm:px-4">
          <ol className="relative space-y-7">
            {sentencesOf(activeLesson.explanation).map((line, i, all) => (
              <li key={i} className="grid grid-cols-[1.25rem_1fr] gap-4 sm:gap-6" style={{ animationDelay: `${150 + i * 80}ms` }}>
                <span className="relative flex flex-col items-center">
                  <span className="mt-[0.7rem] h-3 w-3 rounded-full bg-lilac-deep" aria-hidden="true" />
                  {i < all.length - 1 && <span className="-mb-7 mt-2 w-px flex-1 bg-lilac" aria-hidden="true" />}
                </span>
                <p className="max-w-[60ch] text-[1.125rem] leading-[1.7] text-ink">
                  <RupeeText text={line} className="text-ink" />
                </p>
              </li>
            ))}
          </ol>
        </section>

        {activeLesson.example && (() => {
          const amounts = (activeLesson.example.scenario.match(RUPEES) || []).slice(0, 4);
          return (
            <section aria-labelledby="example-heading" className="rounded-[2rem] bg-green-soft p-6 sm:p-10">
              <h2 id="example-heading" className="max-w-[30ch] text-[1.5rem] font-medium leading-snug tracking-[-0.025em] text-ink">
                {activeLesson.example.title}
              </h2>
              {amounts.length > 1 && (
                <ol className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-3" aria-label="The amounts in this example">
                  {amounts.map((amt, i) => (
                    <li key={i} className="flex items-center gap-3">
                      {i > 0 && <ArrowRight className="h-5 w-5 text-green" aria-hidden="true" />}
                      <span className={`num rounded-[1rem] px-4 py-2.5 text-[1.75rem] font-light tracking-[-0.03em] ${i === amounts.length - 1 ? 'bg-green-deep text-white' : 'bg-white text-ink'}`}>
                        {amt.replace(/\s/, '')}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              <p className="mt-6 max-w-[62ch] text-[1.0625rem] leading-relaxed text-ink-2">
                <RupeeText text={activeLesson.example.scenario} />
              </p>
              {activeLesson.example.takeaway && (
                <p className="mt-6 max-w-[48ch] text-[1.25rem] font-medium leading-snug tracking-[-0.015em] text-[#20402a]">
                  {activeLesson.example.takeaway}
                </p>
              )}
            </section>
          );
        })()}

        {quizResponse && (
          <section aria-labelledby="result-heading" className="open-section">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 id="result-heading" className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
                  Your Result
                </h2>
                <p className="num mt-2 text-[3.5rem] font-light leading-none tracking-[-0.045em] text-ink">
                  {quizResponse.score}
                  <span className="text-muted"> / {quizResponse.totalQuestions}</span>
                </p>
              </div>
              <p className="num text-[2rem] font-light tracking-[-0.03em] text-amber-deep">+{quizResponse.xpAwarded} XP</p>
            </div>
            <p className="mt-4 max-w-[60ch] text-[1rem] text-ink-2">
              {quizResponse.xpAwarded > 0
                ? `You’re on ${quizResponse.totalUserXp.toLocaleString('en-IN')} XP, level ${quizResponse.level}.`
                : quizResponse.duplicateAttempt
                  ? `You’d already earned the XP for these answers, so your total stays at ${quizResponse.totalUserXp.toLocaleString('en-IN')} XP.`
                  : 'Read the explanations below, then try again for XP.'}
            </p>

            {Array.isArray(quizResponse.newlyEarnedBadges) && quizResponse.newlyEarnedBadges.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {quizResponse.newlyEarnedBadges.map((badge) => (
                  <li key={badge.name} className="tag tag-amber">
                    <Award className="h-3.5 w-3.5" />
                    New badge: {badge.name}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              {nextLesson && (
                <button type="button" onClick={() => openLesson(nextLesson)} className="btn btn-primary pr-5">
                  Next: {nextLesson.title}
                  <span className="chip-arrow">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </button>
              )}
              <button type="button" onClick={handleRetakeQuiz} className="btn btn-secondary">
                <RotateCcw className="h-4 w-4" />
                Try again
              </button>
              <button
                type="button"
                onClick={() => {
                  closeLesson();
                  // The leaderboard sits under the lesson list; jump there once it has rendered.
                  requestAnimationFrame(() => document.getElementById('leaderboard')?.scrollIntoView({ behavior: 'smooth' }));
                }}
                className="btn btn-ghost"
              >
                <Trophy className="h-4 w-4" />
                Leaderboard
              </button>
            </div>
          </section>
        )}

        <section aria-labelledby="quiz-heading" className="open-section">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="quiz-heading" className="text-[1.5rem] font-medium tracking-[-0.02em] text-ink">
              Check What You Learned
            </h2>
            <p className="num text-[0.9375rem] text-muted">
              <span className="text-amber-deep">{activeLesson.progress?.xpAwarded ?? 0}</span> / {activeLesson.maxXp} XP
            </p>
          </div>

          {submitError && (
            <p role="alert" className="mt-4 flex items-start gap-2.5 text-[0.9375rem] text-loss">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {submitError}
            </p>
          )}

          <form onSubmit={handleSubmitQuiz} className="mt-8">
            <ol className="space-y-10">
              {activeLesson.questions.map((question, qIndex) => {
                const graded = quizResponse?.results?.[qIndex] || null;
                const chosenIndex = selectedAnswers[qIndex];

                return (
                  <li key={question.id}>
                    <fieldset>
                      <legend className="flex items-start gap-4 text-[1.125rem] font-medium leading-snug text-ink">
                        <span className="num text-muted">{qIndex + 1}</span>
                        <span>{question.question}</span>
                      </legend>
                      <div className="mt-4 space-y-2 pl-8">
                        {question.options.map((optionText, optIndex) => {
                          const isSelected = chosenIndex === optIndex;
                          const isCorrectOption = graded && graded.correctIndex === optIndex;
                          const isWrongSelection = graded && isSelected && !graded.isCorrect;
                          const tone = isCorrectOption
                            ? 'border-green bg-green-soft text-green-deep'
                            : isWrongSelection
                              ? 'border-loss bg-loss-soft text-loss'
                              : isSelected
                                ? 'border-ink bg-white text-ink'
                                : 'border-line bg-white text-ink hover:border-line-strong';
                          return (
                            <button
                              key={`${question.id}-${optIndex}`}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              disabled={submitting || Boolean(quizResponse)}
                              onClick={() => handleSelectOption(qIndex, optIndex)}
                              className={`flex w-full items-center gap-3.5 rounded-[1rem] border px-4 py-3.5 text-left text-[1rem] transition-all duration-150 active:scale-[0.99] disabled:cursor-default disabled:active:scale-100 ${tone}`}
                            >
                              <span
                                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-150 ${
                                  isSelected || isCorrectOption ? 'border-current' : 'border-line-strong'
                                }`}
                                aria-hidden="true"
                              >
                                {(isSelected || isCorrectOption) && <span className="pop-in h-2 w-2 rounded-full bg-current" />}
                              </span>
                              <span className="leading-snug">{optionText}</span>
                              {isCorrectOption && <CheckCircle2 className="pop-in ml-auto h-4 w-4 shrink-0" aria-label="Right answer" />}
                              {isWrongSelection && <XCircle className="pop-in ml-auto h-4 w-4 shrink-0" aria-label="Your answer" />}
                            </button>
                          );
                        })}
                      </div>
                      {graded && <p className="rise-in mt-3 max-w-[62ch] pl-8 text-[0.9375rem] leading-relaxed text-ink-2">{graded.explanation}</p>}
                    </fieldset>
                  </li>
                );
              })}
            </ol>

            {!quizResponse && (
              <div className="mt-10 flex flex-col-reverse items-stretch gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[0.9375rem] text-muted">25 XP for each new right answer.</p>
                <button type="submit" disabled={submitting || !allAnswered} className="btn btn-primary pr-5">
                  {submitting ? 'Checking…' : 'Check my answers'}
                  <span className="chip-arrow">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  </span>
                </button>
              </div>
            )}
          </form>
        </section>
      </div>
    );
  }

  // ==========================================
  // LEARNING HUB OVERVIEW + LEADERBOARD TABS
  // ==========================================
  return (
    <div className="space-y-4">
      {/* Lessons: "up next" black card + lesson list + leaderboard */}
      <h1 className="sr-only">Lessons</h1>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-[1.25rem] bg-loss-soft p-4 text-[0.9375rem] text-loss">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2.5 rounded-[1.75rem] bg-canvas py-16 text-[0.9375rem] text-muted">
          <Loader2 className="h-5 w-5 animate-spin text-amber" /> Loading lessons…
        </div>
      ) : lessons.length === 0 ? (
        <div className="rounded-[1.75rem] bg-canvas p-10 text-[0.9375rem] text-muted">
          No lessons came back. Check your connection and refresh.
        </div>
      ) : (
        (() => {
          const mastered = (l) => (l.progress?.bestScore ?? 0) >= (l.progress?.totalQuestions ?? l.questions?.length ?? 3);
          const next = lessons.find((l) => !mastered(l)) || lessons[0];
          return (
            <div className="space-y-10">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-1">
                <h2 className="text-[1.25rem] font-medium tracking-[-0.02em]">
                  {lessons.filter(mastered).length} of {lessons.length} Lessons Mastered
                </h2>
                <p className="text-[0.9375rem] text-muted">25 XP for each new right answer</p>
              </div>
              <div className="-mt-6">
                <Chapters lessons={lessons} mastered={mastered} nextId={next.id} onOpen={openLesson} />
              </div>

            <div id="leaderboard" className="scroll-mt-6">
              <LeaderboardCard refreshKey={leaderboardRefreshKey} title="Leaderboard" subtitle="Top 10 by XP" plain />
            </div>
            </div>
          );
        })()
      )}
    </div>
  );
}
