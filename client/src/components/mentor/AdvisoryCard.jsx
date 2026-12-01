import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Lightbulb,
  ShieldAlert,
  Target,
  TrendingUp,
} from 'lucide-react';

const PRIORITY = {
  high: 'tag-loss',
  medium: 'tag-amber',
  low: 'tag-green',
};

function PriorityBadge({ level }) {
  const lowered = String(level || 'medium').toLowerCase();
  return <span className={`tag capitalize ${PRIORITY[lowered] || 'tag-neutral'}`}>{lowered}</span>;
}

/** A white tile on the sunken answer surface. */
function Tile({ label, labelClass = 'text-ink-2', children }) {
  return (
    <div className="pt-3">
      <p className={`text-[0.8125rem] font-medium ${labelClass}`}>{label}</p>
      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink">{children}</p>
    </div>
  );
}

/** A titled bullet list, tinted by meaning (good / bad). */
function Points({ icon: Icon, title, items, tone }) {
  const tones = {
    good: { wrap: '', head: 'text-green-deep', dot: 'bg-green' },
    bad: { wrap: '', head: 'text-loss', dot: 'bg-loss' },
    plain: { wrap: '', head: 'text-ink-2', dot: 'bg-line-strong' },
  }[tone];
  return (
    <div className={`pt-3 ${tones.wrap}`}>
      <p className={`flex items-center gap-2 text-[0.875rem] font-medium ${tones.head}`}>
        {Icon && <Icon className="h-4 w-4" />}
        {title}
      </p>
      <ul className="mt-3 space-y-2">
        {items.map((item, idx) => (
          <li key={idx} className="flex gap-2.5 text-[0.9375rem] leading-relaxed text-ink">
            <span className={`mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full ${tones.dot}`} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A one-line callout: label in its colour, text in ink. */
function Note({ icon: Icon, label, tone = 'green', children }) {
  const tones = {
    green: 'bg-green-soft text-green-deep',
    amber: 'bg-amber-soft text-amber-deep',
    lilac: 'bg-lilac/45 text-lilac-deep',
    plain: 'bg-[#f5f4f0] text-ink-2',
  }[tone];
  return (
    <div className={`flex items-start gap-3 rounded-[1.125rem] px-4 py-3.5 ${tones}`}>
      {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" />}
      <p className="text-[0.9375rem] leading-relaxed">
        <span className="font-medium">{label}</span> <span className="text-ink">{children}</span>
      </p>
    </div>
  );
}

function Item({ index, title, badge, children }) {
  return (
    <div className="pt-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="flex gap-2.5 text-[1rem] text-ink">
          {index != null && <span className="num text-muted">{index}</span>}
          {title}
        </h4>
        {badge}
      </div>
      <div className="mt-2 space-y-1.5 text-[0.9375rem] leading-relaxed text-ink-2">{children}</div>
    </div>
  );
}

export default function AdvisoryCard({ section, advisory }) {
  if (!advisory) return null;

  return (
    <div className="rise-in space-y-3 rounded-[1.5rem] bg-white p-5 sm:p-7">
      {(advisory.headline || advisory.summary) && (
        <div className="px-1">
          {advisory.headline && (
            <h3 className="text-[1.25rem] font-medium leading-tight tracking-[-0.02em] text-ink">{advisory.headline}</h3>
          )}
          {advisory.summary && (
            <p className="mt-2 max-w-[68ch] text-[1rem] leading-relaxed text-ink-2">{advisory.summary}</p>
          )}
        </div>
      )}

      {/* 1. Performance analysis */}
      {section === 'performance_analysis' && (
        <>
          {advisory.metricsInsight && (
            <div className="grid gap-3 md:grid-cols-3">
              <Tile label="Savings" labelClass="text-green-deep">
                {advisory.metricsInsight.savings}
              </Tile>
              <Tile label="Spending">{advisory.metricsInsight.spending}</Tile>
              <Tile label="Debt" labelClass="text-loss">
                {advisory.metricsInsight.debt}
              </Tile>
            </div>
          )}

          {(advisory.strengths?.length > 0 || advisory.weaknesses?.length > 0) && (
            <div className="grid gap-3 md:grid-cols-2">
              {advisory.strengths?.length > 0 && (
                <Points icon={CheckCircle2} title="What Went Well" items={advisory.strengths} tone="good" />
              )}
              {advisory.weaknesses?.length > 0 && (
                <Points icon={AlertTriangle} title="What to Improve" items={advisory.weaknesses} tone="bad" />
              )}
            </div>
          )}

          {advisory.keyTakeaway && (
            <Note icon={Lightbulb} label="Key takeaway:" tone="plain">
              {advisory.keyTakeaway}
            </Note>
          )}
        </>
      )}

      {/* 2. Mistake detection */}
      {section === 'mistake_detection' && (
        <>
          {advisory.mistakes?.length > 0 ? (
            <div className="space-y-3">
              {advisory.mistakes.map((mistake, idx) => (
                <Item
                  key={`${mistake.title}-${idx}`}
                  title={
                    <span className="flex flex-wrap items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-amber-deep" />
                      {mistake.title}
                      {mistake.month && <span className="tag tag-neutral num">Month {mistake.month}</span>}
                    </span>
                  }
                  badge={<PriorityBadge level={mistake.severity} />}
                >
                  {mistake.whatHappened && (
                    <p>
                      <span className="font-medium text-ink">What happened:</span> {mistake.whatHappened}
                    </p>
                  )}
                  {mistake.whyRisky && (
                    <p>
                      <span className="font-medium text-amber-deep">Why it was risky:</span> {mistake.whyRisky}
                    </p>
                  )}
                  {mistake.howToFix && (
                    <p>
                      <span className="font-medium text-green-deep">How to fix it:</span> {mistake.howToFix}
                    </p>
                  )}
                </Item>
              ))}
            </div>
          ) : (
            <Note icon={CheckCircle2} label="Nothing serious." tone="green">
              No big money mistakes in this run.
            </Note>
          )}

          {advisory.positiveHabits?.length > 0 && (
            <Points icon={CheckCircle2} title="Good Habits" items={advisory.positiveHabits} tone="good" />
          )}
        </>
      )}

      {/* 3. Personalised advice */}
      {section === 'personalized_advice' && (
        <>
          <div className="space-y-3">
            {advisory.actionPlan?.map((item, idx) => (
              <Item key={`${item.title}-${idx}`} index={idx + 1} title={item.title} badge={<PriorityBadge level={item.priority} />}>
                <p className="text-ink">{item.recommendation}</p>
                {(item.targetMetric || item.impact) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
                    {item.targetMetric && <span className="tag tag-neutral num">Target: {item.targetMetric}</span>}
                    {item.impact && <span className="text-[0.875rem] text-green-deep">{item.impact}</span>}
                  </div>
                )}
              </Item>
            ))}
          </div>

          {advisory.indianContextTip && (
            <Note icon={Lightbulb} label="Good to know in India:" tone="amber">
              {advisory.indianContextTip}
            </Note>
          )}
        </>
      )}

      {/* 4. Explain my decisions */}
      {section === 'explain_decisions' && (
        <>
          {advisory.decisionImpact?.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {advisory.decisionImpact.map((item, idx) => (
                <Tile key={`${item.area}-${idx}`} label={item.area} labelClass="text-green-deep">
                  {item.explanation}
                </Tile>
              ))}
            </div>
          )}

          {advisory.eventEffect && (
            <Note label="What the event did:" tone="lilac">
              {advisory.eventEffect}
            </Note>
          )}

          {advisory.nextTimeTip && (
            <Note icon={Lightbulb} label="Next time:" tone="green">
              {advisory.nextTimeTip}
            </Note>
          )}
        </>
      )}

      {/* 5. Practice challenges */}
      {section === 'financial_challenges' && (
        <div className="grid gap-3 md:grid-cols-3">
          {advisory.challenges?.map((ch, idx) => (
            <div key={`${ch.title}-${idx}`} className="flex flex-col pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-soft text-amber-deep">
                  <Target className="h-4 w-4" />
                </span>
                {ch.difficulty && <span className="tag tag-neutral capitalize">{ch.difficulty}</span>}
              </div>
              <h4 className="mt-3 text-[1.0625rem] leading-snug text-ink">{ch.title}</h4>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">{ch.scenario}</p>
              {ch.goal && (
                <p className="mb-4 mt-3 rounded-[0.875rem] bg-green-soft px-3 py-2.5 text-[0.875rem] text-green-deep">
                  <span className="font-medium">Goal:</span> <span className="text-ink">{ch.goal}</span>
                </p>
              )}
              {(ch.hint || ch.learningOutcome) && (
                <div className="mt-auto space-y-1.5 pt-3 text-[0.8125rem] text-muted">
                  {ch.hint && (
                    <p>
                      <span className="font-medium text-ink-2">Hint:</span> {ch.hint}
                    </p>
                  )}
                  {ch.learningOutcome && (
                    <p>
                      <span className="font-medium text-ink-2">You’ll learn:</span> {ch.learningOutcome}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 6. Business mentor */}
      {section === 'business_mentor' && (
        <>
          {advisory.evaluation && (
            <div className="grid gap-3 md:grid-cols-2">
              <Tile label="Stock">{advisory.evaluation.inventory}</Tile>
              <Tile label="Pricing">{advisory.evaluation.pricing}</Tile>
              <Tile label="Marketing">{advisory.evaluation.marketing}</Tile>
              <Tile label="Costs and profit">{advisory.evaluation.expensesAndProfitability}</Tile>
            </div>
          )}

          {(advisory.strengths?.length > 0 || advisory.risks?.length > 0) && (
            <div className="grid gap-3 md:grid-cols-2">
              {advisory.strengths?.length > 0 && (
                <Points icon={TrendingUp} title="What Worked" items={advisory.strengths} tone="good" />
              )}
              {advisory.risks?.length > 0 && (
                <Points icon={AlertTriangle} title="Risks" items={advisory.risks} tone="bad" />
              )}
            </div>
          )}

          {advisory.recommendations?.length > 0 && (
            <div className="space-y-3">
              <p className="flex items-center gap-2 px-1 text-[0.875rem] font-medium text-ink-2">
                <Compass className="h-4 w-4" />
                What to do next
              </p>
              {advisory.recommendations.map((rec, idx) => (
                <Item key={`${rec.title}-${idx}`} index={idx + 1} title={rec.title} badge={<PriorityBadge level={rec.priority} />}>
                  <p className="text-ink">{rec.action}</p>
                  {rec.expectedImpact && <p className="text-[0.875rem] text-green-deep">{rec.expectedImpact}</p>}
                </Item>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
