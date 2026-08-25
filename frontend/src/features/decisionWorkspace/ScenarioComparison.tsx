import { useEffect, useMemo, useState } from "react";

import type { SavedScenarioDefinition } from "./types";

export function ScenarioComparison({
  scenarios,
}: {
  scenarios: SavedScenarioDefinition[];
}) {
  const [baselineId, setBaselineId] = useState<string>("");

  const defaultBaseline = useMemo(() => pickDefaultBaseline(scenarios), [scenarios]);

  useEffect(() => {
    if (!defaultBaseline) {
      setBaselineId("");
      return;
    }
    if (!baselineId || !scenarios.some((item) => item.id === baselineId)) {
      setBaselineId(defaultBaseline.id);
    }
  }, [baselineId, defaultBaseline, scenarios]);

  if (scenarios.length < 2) {
    return null;
  }

  const baseline =
    scenarios.find((item) => item.id === baselineId) ?? defaultBaseline ?? scenarios[0];

  return (
    <section className="comparison-workspace" aria-labelledby="saved-scenario-compare-title">
      <h3 id="saved-scenario-compare-title">Compare saved scenarios</h3>
      <p className="status-note">
        Choose a baseline to understand what changes across alternatives.
      </p>
      <div className="field-group comparison-baseline-picker">
        <label htmlFor="saved-scenario-baseline">Baseline decision</label>
        <select
          id="saved-scenario-baseline"
          value={baseline.id}
          onChange={(event) => setBaselineId(event.target.value)}
        >
          {scenarios.map((scenario) => (
            <option key={scenario.id} value={scenario.id}>
              {scenario.name}
            </option>
          ))}
        </select>
      </div>
      <div className="comparison-grid" role="list" aria-label="Saved scenario comparison">
        {scenarios.map((scenario) => {
          const delta = buildDelta(scenario, baseline);
          const isBaseline = scenario.id === baseline.id;

          return (
            <article key={scenario.id} className="comparison-card" role="listitem">
              <h4>{scenario.name}</h4>
              {isBaseline ? <p className="source-badge">Baseline</p> : null}
              <p>
                {scenario.base_request.origin}
                {" -> "}
                {scenario.base_request.destination}
              </p>
              <p>
                {scenario.base_request.departure_date} to {scenario.base_request.return_date}
              </p>
              <p>
                {scenario.base_request.travelers} travelers • {scenario.base_request.rooms} rooms
              </p>
              <p>Priority: {formatPriority(scenario.scenario.priority)}</p>
              <p>
                Budget: {scenario.scenario.budget_limit !== null ? `INR ${Math.round(scenario.scenario.budget_limit).toLocaleString()}` : "No limit"}
              </p>
              <p>
                Estimated total: {scenario.snapshot.estimated_trip_total !== null ? `INR ${Math.round(scenario.snapshot.estimated_trip_total).toLocaleString()}` : "Not available"}
              </p>
              <p>Fit: {scenario.snapshot.fit_label ?? "Not available"}</p>
              {!isBaseline ? (
                <div className="comparison-delta-list" aria-label="Deterministic differences">
                  {delta.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
      <ul>
        {buildDifferenceLines(scenarios, baseline).map((line) => (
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

function pickDefaultBaseline(
  scenarios: SavedScenarioDefinition[]
): SavedScenarioDefinition | null {
  if (!scenarios.length) {
    return null;
  }

  return [...scenarios].sort((a, b) => {
    const left = a.snapshot.estimated_trip_total;
    const right = b.snapshot.estimated_trip_total;

    if (left === null && right === null) {
      return a.name.localeCompare(b.name);
    }
    if (left === null) {
      return 1;
    }
    if (right === null) {
      return -1;
    }
    if (left !== right) {
      return left - right;
    }

    return a.name.localeCompare(b.name);
  })[0];
}

function buildDelta(
  scenario: SavedScenarioDefinition,
  baseline: SavedScenarioDefinition
): string[] {
  const lines: string[] = [];

  if (
    scenario.snapshot.estimated_trip_total !== null &&
    baseline.snapshot.estimated_trip_total !== null
  ) {
    const diff = scenario.snapshot.estimated_trip_total - baseline.snapshot.estimated_trip_total;
    if (diff < 0) {
      lines.push(`Lower cost by INR ${Math.round(Math.abs(diff)).toLocaleString()} vs baseline`);
    } else if (diff > 0) {
      lines.push(`Higher cost by INR ${Math.round(diff).toLocaleString()} vs baseline`);
    } else {
      lines.push("Same estimated total as baseline");
    }
  }

  if (scenario.scenario.priority !== baseline.scenario.priority) {
    lines.push(`Priority changed (${formatPriority(scenario.scenario.priority)})`);
  }

  if (scenario.scenario.budget_limit !== baseline.scenario.budget_limit) {
    lines.push("Budget changed");
  }

  if (scenario.base_request.travelers !== baseline.base_request.travelers) {
    lines.push("Traveler count changed");
  }

  if (scenario.base_request.rooms !== baseline.base_request.rooms) {
    lines.push("Room count changed");
  }

  if (scenario.snapshot.fit_label !== baseline.snapshot.fit_label) {
    lines.push("Fit changed");
  }

  return lines.length > 0 ? lines : ["No meaningful difference from baseline"];
}

function buildDifferenceLines(
  scenarios: SavedScenarioDefinition[],
  baseline: SavedScenarioDefinition
): string[] {
  const lines: string[] = [];

  const alternatives = scenarios.filter((item) => item.id !== baseline.id);
  if (!alternatives.length) {
    return ["Add another scenario to compare against the baseline."];
  }

  const cheapest = pickDefaultBaseline(scenarios);
  if (cheapest && cheapest.id !== baseline.id) {
    lines.push(`${cheapest.name} is the lowest-cost option in this comparison.`);
  }

  for (const item of alternatives) {
    if (
      baseline.snapshot.estimated_trip_total !== null &&
      item.snapshot.estimated_trip_total !== null
    ) {
      const diff = item.snapshot.estimated_trip_total - baseline.snapshot.estimated_trip_total;
      if (diff > 0) {
        lines.push(`${item.name} costs INR ${Math.round(diff).toLocaleString()} more than ${baseline.name}.`);
      } else if (diff < 0) {
        lines.push(`${item.name} costs INR ${Math.round(Math.abs(diff)).toLocaleString()} less than ${baseline.name}.`);
      }
    }
  }

  return lines.length > 0 ? lines : ["Compared scenarios are closely aligned with this baseline."];
}
