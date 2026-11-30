import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';

function PriorityBadge({ level }) {
  const lowered = String(level || 'medium').toLowerCase();
  const styles =
    lowered === 'high'
      ? 'border-rose-400/35 bg-rose-500/15 text-rose-200'
      : lowered === 'low'
        ? 'border-emerald-400/30 bg-emerald-400/12 text-emerald-200'
        : 'border-amber-400/30 bg-amber-400/12 text-amber-200';

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${styles}`}
    >
      {lowered}
    </span>
  );
}

export default function AdvisoryCard({ section, advisory }) {
  if (!advisory) return null;

  return (
    <div className="rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/[0.06] via-[#091122] to-indigo-500/[0.06] p-5 space-y-5">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
            <Sparkles className="h-3 w-3" />
            Groq AI Analysis
          </span>
          {advisory.model && (
            <span className="font-mono text-[11px] text-slate-400">{advisory.model}</span>
          )}
        </div>
        <h3 className="mt-2.5 font-display text-lg font-bold text-white">{advisory.headline}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{advisory.summary}</p>
      </div>

      {/* 1. Performance Analysis */}
      {section === 'performance_analysis' && (
        <>
          {advisory.metricsInsight && (
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-[#070c18]/80 p-3.5">
                <p className="font-mono text-[11px] uppercase text-emerald-300">Savings</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {advisory.metricsInsight.savings}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070c18]/80 p-3.5">
                <p className="font-mono text-[11px] uppercase text-sky-300">Spending</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {advisory.metricsInsight.spending}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070c18]/80 p-3.5">
                <p className="font-mono text-[11px] uppercase text-rose-300">Debt</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {advisory.metricsInsight.debt}
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {advisory.strengths?.length > 0 && (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Strengths
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-200">
                  {advisory.strengths.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {advisory.weaknesses?.length > 0 && (
              <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.05] p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Areas to Improve
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-200">
                  {advisory.weaknesses.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {advisory.keyTakeaway && (
            <div className="rounded-xl border border-sky-400/25 bg-sky-400/[0.07] px-4 py-3 text-xs text-sky-100">
              <strong className="text-sky-200">Key Takeaway:</strong> {advisory.keyTakeaway}
            </div>
          )}
        </>
      )}

      {/* 2. Mistake Detection */}
      {section === 'mistake_detection' && (
        <>
          {advisory.mistakes?.length > 0 ? (
            <div className="space-y-3">
              {advisory.mistakes.map((mistake, idx) => (
                <div
                  key={`${mistake.title}-${idx}`}
                  className="rounded-xl border border-amber-400/20 bg-[#070c18]/85 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-amber-300" />
                      <h4 className="text-sm font-semibold text-white">{mistake.title}</h4>
                      {mistake.month && (
                        <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                          Month {mistake.month}
                        </span>
                      )}
                    </div>
                    <PriorityBadge level={mistake.severity} />
                  </div>
                  {mistake.whatHappened && (
                    <p className="mt-2 text-xs text-slate-300">
                      <strong className="text-white">What happened:</strong> {mistake.whatHappened}
                    </p>
                  )}
                  {mistake.whyRisky && (
                    <p className="mt-1.5 text-xs text-amber-200/90">
                      <strong className="text-amber-200">Why it was risky:</strong> {mistake.whyRisky}
                    </p>
                  )}
                  {mistake.howToFix && (
                    <p className="mt-1.5 text-xs text-emerald-200/90">
                      <strong className="text-emerald-200">How to fix:</strong> {mistake.howToFix}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-xs text-emerald-200">
              No major financial mistakes detected in the recorded simulation history.
            </div>
          )}

          {advisory.positiveHabits?.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs font-semibold text-emerald-300">Positive Habits Observed</p>
              <ul className="mt-2 space-y-1 text-xs text-slate-200">
                {advisory.positiveHabits.map((habit, idx) => (
                  <li key={idx}>• {habit}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* 3. Personalized Advice */}
      {section === 'personalized_advice' && (
        <>
          <div className="space-y-3">
            {advisory.actionPlan?.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="rounded-xl border border-white/10 bg-[#070c18]/85 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-white">
                    {idx + 1}. {item.title}
                  </h4>
                  <PriorityBadge level={item.priority} />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-200">{item.recommendation}</p>
                <div className="mt-2.5 flex flex-wrap gap-3 text-[11px]">
                  {item.targetMetric && (
                    <span className="rounded-lg border border-sky-400/25 bg-sky-400/10 px-2.5 py-1 font-mono text-sky-200">
                      Target: {item.targetMetric}
                    </span>
                  )}
                  {item.impact && (
                    <span className="text-emerald-300">Impact: {item.impact}</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {advisory.indianContextTip && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-3.5 text-xs text-amber-100">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                <strong className="text-amber-200">Indian Context Tip:</strong>{' '}
                {advisory.indianContextTip}
              </span>
            </div>
          )}
        </>
      )}

      {/* 4. Explain My Decisions */}
      {section === 'explain_decisions' && (
        <>
          {advisory.decisionImpact?.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {advisory.decisionImpact.map((item, idx) => (
                <div
                  key={`${item.area}-${idx}`}
                  className="rounded-xl border border-white/10 bg-[#070c18]/85 p-3.5"
                >
                  <p className="font-mono text-[11px] font-semibold uppercase text-emerald-300">
                    {item.area}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {item.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}

          {advisory.eventEffect && (
            <div className="rounded-xl border border-indigo-400/25 bg-indigo-500/[0.08] p-3.5 text-xs text-indigo-100">
              <strong className="text-indigo-200">How the Monthly Event Affected You:</strong>{' '}
              {advisory.eventEffect}
            </div>
          )}

          {advisory.nextTimeTip && (
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.07] p-3.5 text-xs text-emerald-100">
              <strong className="text-emerald-200">For Next Time:</strong> {advisory.nextTimeTip}
            </div>
          )}
        </>
      )}

      {/* 5. Financial Challenges */}
      {section === 'financial_challenges' && (
        <div className="grid gap-4 md:grid-cols-3">
          {advisory.challenges?.map((ch, idx) => (
            <div
              key={`${ch.title}-${idx}`}
              className="flex flex-col justify-between rounded-2xl border border-indigo-400/20 bg-[#070c18]/85 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Target className="h-4 w-4 text-indigo-300" />
                  <span className="rounded-full border border-indigo-400/30 bg-indigo-400/12 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-200">
                    {ch.difficulty}
                  </span>
                </div>
                <h4 className="mt-2.5 text-sm font-bold text-white">{ch.title}</h4>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{ch.scenario}</p>
                <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2 text-xs text-emerald-200">
                  <strong>Goal:</strong> {ch.goal}
                </div>
              </div>
              <div className="mt-3 space-y-1.5 border-t border-white/8 pt-3 text-[11px] text-slate-400">
                {ch.hint && (
                  <p>
                    <strong className="text-slate-200">Hint:</strong> {ch.hint}
                  </p>
                )}
                {ch.learningOutcome && (
                  <p>
                    <strong className="text-sky-300">Skill:</strong> {ch.learningOutcome}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 6. Business Mentor */}
      {section === 'business_mentor' && (
        <>
          {advisory.evaluation && (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#070c18]/85 p-3.5">
                <p className="font-mono text-[11px] uppercase text-indigo-300">Inventory</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {advisory.evaluation.inventory}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070c18]/85 p-3.5">
                <p className="font-mono text-[11px] uppercase text-emerald-300">Pricing</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {advisory.evaluation.pricing}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070c18]/85 p-3.5">
                <p className="font-mono text-[11px] uppercase text-sky-300">Marketing</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {advisory.evaluation.marketing}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070c18]/85 p-3.5">
                <p className="font-mono text-[11px] uppercase text-amber-300">
                  Expenses &amp; Profitability
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {advisory.evaluation.expensesAndProfitability}
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {advisory.strengths?.length > 0 && (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Business Strengths
                </p>
                <ul className="mt-2 space-y-1 text-xs text-slate-200">
                  {advisory.strengths.map((s, idx) => (
                    <li key={idx}>• {s}</li>
                  ))}
                </ul>
              </div>
            )}

            {advisory.risks?.length > 0 && (
              <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.05] p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Operational Risks
                </p>
                <ul className="mt-2 space-y-1 text-xs text-slate-200">
                  {advisory.risks.map((r, idx) => (
                    <li key={idx}>• {r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {advisory.recommendations?.length > 0 && (
            <div className="space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
                <Compass className="h-3.5 w-3.5" />
                Actionable Business Recommendations
              </p>
              {advisory.recommendations.map((rec, idx) => (
                <div
                  key={`${rec.title}-${idx}`}
                  className="rounded-xl border border-white/10 bg-[#070c18]/85 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-white">
                      {idx + 1}. {rec.title}
                    </h4>
                    <PriorityBadge level={rec.priority} />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{rec.action}</p>
                  {rec.expectedImpact && (
                    <p className="mt-1 text-[11px] text-emerald-300">
                      Expected Impact: {rec.expectedImpact}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
