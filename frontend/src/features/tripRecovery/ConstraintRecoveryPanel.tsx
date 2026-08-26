import type { ConstraintRecoveryResponse } from "../../types/trips";

type ConstraintRecoveryPanelProps = {
  recovery: ConstraintRecoveryResponse;
  onApplySuggestion: (suggestionId: string) => void;
  onResetToOriginal: () => void;
};

export function ConstraintRecoveryPanel({
  recovery,
  onApplySuggestion,
  onResetToOriginal,
}: ConstraintRecoveryPanelProps) {
  if (
    recovery.recovery_status !== "RECOVERY_AVAILABLE" &&
    recovery.recovery_status !== "NO_RECOVERY_FOUND"
  ) {
    return null;
  }

  return (
    <section className="result-card" aria-labelledby="constraint-recovery-title">
      <h3 id="constraint-recovery-title">
        No options match your current must-have requirements
      </h3>
      <p className="status-note">Based on what you told us, one or more must-have limits currently block all options.</p>
      <p>
        No options satisfy all of your must-have requirements. You can keep your
        original requirements or review controlled relaxations below. Nothing is
        applied until you choose "Apply to planning".
      </p>

      {recovery.suggestions[0] ? (
        <p>
          Most restrictive right now: {recovery.suggestions[0].original_value}. If relaxed to {recovery.suggestions[0].proposed_value},
          {" "}
          {recovery.suggestions[0].eligible_option_count} option(s) become eligible.
        </p>
      ) : null}

      {recovery.recovery_status === "NO_RECOVERY_FOUND" ? (
        <p className="status-note" role="status">
          No controlled relaxation produced a valid option. Your original
          requirements remain unchanged.
        </p>
      ) : null}

      {recovery.suggestions.length > 0 ? (
        <div className="recovery-grid" role="list" aria-label="Recovery suggestions">
          {recovery.suggestions.map((suggestion) => (
            <article key={suggestion.suggestion_id} className="recovery-card" role="listitem">
              <p className="source-badge" aria-label="Recovery warning">
                {suggestion.warning}
              </p>
              <h4>
                {suggestion.original_value} {" -> "} {suggestion.proposed_value}
              </h4>
              <p>{suggestion.what_changed}</p>
              <p className="status-note">{suggestion.why_it_helps}</p>
              <p>
                {suggestion.eligible_option_count} option(s) become eligible.
                {" "}
                Best total: {suggestion.estimated_total !== null ? `INR ${Math.round(suggestion.estimated_total).toLocaleString()}` : "N/A"}
              </p>
              <p>
                Best fit: {suggestion.fit ?? "N/A"} | Score: {suggestion.score ?? "N/A"}
              </p>
              <p>Affected scope: {suggestion.affected_scope}</p>
              {suggestion.diagnostic?.observed_value !== null && suggestion.diagnostic?.observed_value !== undefined ? (
                <p>
                  Current: {formatDiagnosticValue(suggestion.diagnostic.metric, suggestion.diagnostic.observed_value)}
                </p>
              ) : null}
              {suggestion.diagnostic?.required_value !== null && suggestion.diagnostic?.required_value !== undefined ? (
                <p>
                  Your limit: {formatDiagnosticValue(suggestion.diagnostic.metric, suggestion.diagnostic.required_value)}
                </p>
              ) : null}
              {suggestion.tradeoffs.length > 0 ? (
                <ul>
                  {suggestion.tradeoffs.map((line) => (
                    <li key={`${suggestion.suggestion_id}-${line}`}>{line}</li>
                  ))}
                </ul>
              ) : null}
              <button
                type="button"
                className="secondary-button"
                onClick={() => onApplySuggestion(suggestion.suggestion_id)}
              >
                Apply to planning
              </button>
            </article>
          ))}
        </div>
      ) : null}

      <div className="trip-action-row">
        <button type="button" className="secondary-button" onClick={onResetToOriginal}>
          Reset to original requirements
        </button>
      </div>
    </section>
  );
}

function formatDiagnosticValue(metric: string | null | undefined, value: number): string {
  if (metric === "estimated_trip_total_inr" || metric === "nightly_price_inr") {
    return `INR ${Math.round(value).toLocaleString()}`;
  }
  if (metric === "duration_minutes") {
    return `${Math.round(value)} minutes`;
  }
  if (metric === "hotel_rating") {
    return value.toFixed(1);
  }
  if (metric === "stops") {
    return `${Math.round(value)} stop(s)`;
  }
  return String(value);
}
