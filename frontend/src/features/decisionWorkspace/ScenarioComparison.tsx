import type { SavedScenarioDefinition } from "./types";

export function ScenarioComparison({
  scenarios,
}: {
  scenarios: SavedScenarioDefinition[];
}) {
  if (scenarios.length < 2) {
    return null;
  }

  const totals = scenarios
    .map((item) => item.snapshot.estimated_trip_total)
    .filter((item): item is number => typeof item === "number");
  const minTotal = totals.length ? Math.min(...totals) : null;

  return (
    <section className="comparison-workspace" aria-labelledby="saved-scenario-compare-title">
      <h3 id="saved-scenario-compare-title">Compare saved scenarios</h3>
      <div className="comparison-grid" role="list" aria-label="Saved scenario comparison">
        {scenarios.map((scenario) => {
          const total = scenario.snapshot.estimated_trip_total;
          const isLowest = total !== null && minTotal !== null && total === minTotal;
          return (
            <article key={scenario.id} className="comparison-card" role="listitem">
              <h4>{scenario.name}</h4>
              <p>{scenario.base_request.destination}</p>
              <p>
                {scenario.base_request.departure_date} to {scenario.base_request.return_date}
              </p>
              <p>
                {scenario.base_request.travelers} travelers • {scenario.base_request.rooms} rooms
              </p>
              <p>Priority: {formatPriority(scenario.scenario.priority)}</p>
              <p>
                Budget: {scenario.scenario.budget_limit ? `INR ${Math.round(scenario.scenario.budget_limit).toLocaleString()}` : "No limit"}
              </p>
              <p>
                Estimated total: {total !== null ? `INR ${Math.round(total).toLocaleString()}` : "Not available"}
              </p>
              <p>Fit: {scenario.snapshot.fit_label ?? "Not available"}</p>
              {isLowest ? <p className="source-badge">Lowest total</p> : null}
            </article>
          );
        })}
      </div>
      <ul>
        {buildDifferenceLines(scenarios).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}

function formatPriority(value: string): string {
  if (value === "LOWEST_COST") {
    return "Lowest Cost";
  }
  if (value === "COMFORT") {
    return "Comfort";
  }
  return "Balanced";
}

function buildDifferenceLines(scenarios: SavedScenarioDefinition[]): string[] {
  const lines: string[] = [];
  const sortedByTotal = scenarios
    .filter((item) => item.snapshot.estimated_trip_total !== null)
    .sort(
      (a, b) =>
        (a.snapshot.estimated_trip_total ?? 0) -
        (b.snapshot.estimated_trip_total ?? 0)
    );

  if (sortedByTotal.length >= 2) {
    const lowest = sortedByTotal[0];
    const highest = sortedByTotal[sortedByTotal.length - 1];
    const lowTotal = lowest.snapshot.estimated_trip_total ?? 0;
    const highTotal = highest.snapshot.estimated_trip_total ?? 0;
    lines.push(
      `${lowest.name} is lower than ${highest.name} by INR ${Math.round(highTotal - lowTotal).toLocaleString()}.`
    );
  }

  const priorities = [...new Set(scenarios.map((item) => item.scenario.priority))];
  if (priorities.length > 1) {
    lines.push("Compared scenarios use different decision priorities.");
  }

  const budgeted = scenarios.filter((item) => item.scenario.budget_limit !== null);
  if (budgeted.length > 0 && budgeted.length !== scenarios.length) {
    lines.push("Some scenarios enforce a budget limit while others remain open-ended.");
  }

  return lines;
}

