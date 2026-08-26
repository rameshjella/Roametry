import type { DecisionBrief } from "./decisionBrief";

export function DecisionBriefPanel({
  brief,
  title,
  extraTradeoffs = [],
}: {
  brief: DecisionBrief;
  title?: string;
  extraTradeoffs?: string[];
}) {
  const nextStep =
    brief.primary_signal === "UNAVAILABLE"
      ? "Plan this journey first to generate a decision summary."
      : brief.eligible
        ? "Select options for compare, then save the decision you want to revisit."
        : "Review must-have limits or apply a recovery suggestion to regain eligible options.";

  return (
    <section className="result-card decision-brief" aria-labelledby="decision-brief-title">
      <h3 id="decision-brief-title">{title ?? "Trip decision brief"}</h3>
      <p className="status-note decision-brief-kicker">What Roametry recommends</p>
      <p className="source-badge" role="status">{brief.primary_label}</p>
      <p className="status-note decision-brief-kicker">Based on what you told us</p>
      <p>{brief.personalization.headline}</p>
      {brief.personalization.details.length > 0 ? (
        <ul>
          {brief.personalization.details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
      <p>
        {brief.eligible
          ? "Eligible under active must-have constraints."
          : "Not eligible under active must-have constraints."}
      </p>
      {brief.score_label ? <p>Preference fit score: {brief.score_label}</p> : null}

      <p className="status-note">Why</p>
      <ul>
        {brief.reasons.slice(0, 4).map((reason) => (
          <li key={`${reason.kind}-${reason.statement}`}>{reason.statement}</li>
        ))}
      </ul>

      {brief.hard_constraint_summary.violated > 0 ? (
        <>
          <p className="status-note">Must constraints excluding this option</p>
          <ul>
            {brief.hard_constraint_summary.violations.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      ) : null}

      {brief.penalized_preferences.length > 0 ? (
        <>
          <p className="status-note">Avoid preferences that reduced fit</p>
          <ul>
            {brief.penalized_preferences.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      ) : null}

      {brief.tradeoffs.length > 0 ? (
        <>
          <p className="status-note">Trade-off</p>
          <ul>
            {brief.tradeoffs.map((item) => (
              <li key={`${item.metric}-${item.compared_to}-${item.statement}`}>{item.statement}</li>
            ))}
            {extraTradeoffs.map((line) => (
              <li key={`geo-${line}`}>{line}</li>
            ))}
          </ul>
        </>
      ) : extraTradeoffs.length > 0 ? (
        <>
          <p className="status-note">Trade-off</p>
          <ul>
            {extraTradeoffs.map((line) => (
              <li key={`geo-${line}`}>{line}</li>
            ))}
          </ul>
        </>
      ) : (
        <p className="status-note">No comparable trade-offs are available yet.</p>
      )}

      <p className="status-note">Baseline</p>
      {brief.baseline.source_label ? (
        <p className="status-note">Source: {brief.baseline.source_label}</p>
      ) : null}
      <p>{brief.baseline.summary}</p>
      {brief.baseline.details.length > 0 ? (
        <ul>
          {brief.baseline.details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}

      {brief.alternatives.length > 0 ? (
        <>
          <p className="status-note">Alternatives</p>
          <ul>
            {brief.alternatives.map((item) => (
              <li key={`${item.signal}-${item.option_id}`}>
                {item.label}: {item.option_id}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {brief.warnings.length > 0 ? (
        <>
          <p className="status-note">Caveats</p>
          <ul>
            {brief.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </>
      ) : null}

      <p className="status-note" role="status">Next step: {nextStep}</p>
    </section>
  );
}

