import { useEffect, useMemo, useState } from "react";

import {
  availablePresets,
  buildDecisionSummary,
  buildWhatChangedLines,
  rankScenariosByPreset,
  type DecisionPresetId,
} from "./decisionAccelerator";
import {
  buildBaselineComparisonKey,
  type DecisionWorkspaceBaselineSessionRepository,
} from "./sessionBaselineRepository";
import {
  scenarioDateRangeLabel,
  scenarioRooms,
  scenarioRouteSummary,
  scenarioTravelers,
  type SavedScenarioDefinition,
} from "./types";

export function ScenarioComparison({
  scenarios,
  baselineSession,
  onRestore,
}: {
  scenarios: SavedScenarioDefinition[];
  baselineSession: DecisionWorkspaceBaselineSessionRepository;
  onRestore: (id: string) => void;
}) {
  const [baselineId, setBaselineId] = useState<string | null>(null);
  const [preset, setPreset] = useState<DecisionPresetId>("BEST_BALANCE");
  const [baselineStatus, setBaselineStatus] = useState("");

  const comparisonKey = useMemo(
    () => buildBaselineComparisonKey(scenarios.map((item) => item.id)),
    [scenarios]
  );

  const presets = useMemo(() => availablePresets(scenarios), [scenarios]);

  useEffect(() => {
    if (!presets.some((item) => item.id === preset)) {
      setPreset("BEST_BALANCE");
    }
  }, [preset, presets]);

  useEffect(() => {
    if (scenarios.length < 2) {
      setBaselineId(null);
      setBaselineStatus("");
      return;
    }

    const storedBaseline = baselineSession.getBaselineId(comparisonKey);
    if (storedBaseline && scenarios.some((item) => item.id === storedBaseline)) {
      if (baselineId !== storedBaseline) {
        setBaselineId(storedBaseline);
        setBaselineStatus("Baseline restored for this session.");
      }
      return;
    }

    if (storedBaseline && !scenarios.some((item) => item.id === storedBaseline)) {
      baselineSession.clearBaselineId(comparisonKey);
      setBaselineStatus("Your previous baseline is no longer available.");
    }

    if (baselineId && !scenarios.some((item) => item.id === baselineId)) {
      setBaselineId(null);
    }
  }, [baselineId, baselineSession, comparisonKey, scenarios]);

  if (scenarios.length < 2) {
    return null;
  }

  const rankedScenarios = rankScenariosByPreset(scenarios, preset);
  const baseline = baselineId
    ? rankedScenarios.find((item) => item.id === baselineId) ?? null
    : null;
  const comparisonAnchor = baseline ?? rankedScenarios[0] ?? scenarios[0];
  const summary = buildDecisionSummary(rankedScenarios, comparisonAnchor);
  const activePreset = presets.find((item) => item.id === preset) ?? presets[0];
  const currentChoice = rankedScenarios[0] ?? null;

  const presetWinners = {
    lowest: rankScenariosByPreset(rankedScenarios, "LOWEST_COST")[0]?.id ?? null,
    balance: rankScenariosByPreset(rankedScenarios, "BEST_BALANCE")[0]?.id ?? null,
    comfort: rankScenariosByPreset(rankedScenarios, "COMFORT")[0]?.id ?? null,
  };

  const valueWinner = presets.some((item) => item.id === "BEST_VALUE")
    ? rankScenariosByPreset(rankedScenarios, "BEST_VALUE")[0]?.id ?? null
    : null;

  const workspaceBrief = buildWorkspaceDecisionBrief(
    rankedScenarios,
    baseline,
    activePreset?.label ?? "Best Balance",
    presetWinners,
    valueWinner
  );

  return (
    <section className="comparison-workspace" aria-labelledby="saved-scenario-compare-title">
      <h3 id="saved-scenario-compare-title">Compare saved scenarios</h3>
      <p className="status-note">
        Select up to 3 saved scenarios, set your baseline, apply a preset, and decide faster.
      </p>
      {baselineStatus ? (
        <p className="status-note" role="status">
          {baselineStatus}
        </p>
      ) : null}

      <section className="result-card decision-brief" aria-label="Saved scenario decision brief">
        <h4>Decision brief</h4>
        <p className="source-badge" role="status">{workspaceBrief.primaryLabel}</p>
        <p>{workspaceBrief.why}</p>
        <p>
          {baseline
            ? `Baseline: ${baseline.name}`
            : "Baseline: not set yet. Set one to unlock baseline deltas."}
        </p>
        {workspaceBrief.tradeoffs.length > 0 ? (
          <>
            <p className="status-note">Trade-offs</p>
            <ul>
              {workspaceBrief.tradeoffs.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="status-note">No comparable trade-offs are available yet.</p>
        )}
        {currentChoice ? (
          <button
            type="button"
            className="primary-button"
            onClick={() => onRestore(currentChoice.id)}
          >
            Continue with recommended scenario
          </button>
        ) : null}
        <p className="status-note">Next action: restore the current choice to continue toward itinerary building.</p>
      </section>

      <section className="decision-summary-strip" aria-label="Decision summary">
        <p>
          Cheapest: <strong>{summary.cheapest?.name ?? "Not available"}</strong>
        </p>
        <p>
          Best balance: <strong>{summary.bestBalance?.name ?? "Not available"}</strong>
        </p>
        <p>
          Most comfortable: <strong>{summary.mostComfortable?.name ?? "Not available"}</strong>
        </p>
        <p>
          Baseline: <strong>{baseline ? baseline.name : "Not set"}</strong>
        </p>
        <p>
          Cost spread: <strong>{summary.lowVsHighDifference ?? "Not available"}</strong>
        </p>
        <p>
          Trade-off: <strong>{summary.majorTradeoff}</strong>
        </p>
      </section>

      <fieldset className="comparison-presets" aria-label="Quick decision presets">
        <legend>Quick decision preset</legend>
        <div className="comparison-preset-grid" role="radiogroup" aria-label="Decision preset">
          {presets.map((item) => (
            <label key={item.id} className="comparison-preset-option">
              <input
                type="radio"
                name="decision-preset"
                value={item.id}
                checked={preset === item.id}
                onChange={() => setPreset(item.id)}
              />
              <span>{item.label}</span>
              <small>{item.description}</small>
            </label>
          ))}
        </div>
      </fieldset>

      <p className="status-note" role="status">
        {activePreset?.label}: {activePreset?.explanation}
      </p>

      <div className="field-group comparison-baseline-picker">
        <label htmlFor="saved-scenario-baseline">Baseline decision</label>
        <select
          id="saved-scenario-baseline"
          value={baseline?.id ?? "NONE"}
          onChange={(event) => {
            if (event.target.value === "NONE") {
              setBaselineId(null);
              baselineSession.clearBaselineId(comparisonKey);
              setBaselineStatus("Baseline cleared for this session.");
              return;
            }

            setBaselineId(event.target.value);
            baselineSession.setBaselineId(comparisonKey, event.target.value);
            setBaselineStatus("Baseline updated for this session.");
          }}
        >
          <option value="NONE">No baseline selected</option>
          {rankedScenarios.map((scenario) => (
            <option key={scenario.id} value={scenario.id}>
              {scenario.name}
            </option>
          ))}
        </select>
      </div>

      <section className="result-card" aria-label="Compact decision matrix">
        <h4>Decision matrix</h4>
        <table className="comparison-matrix">
          <thead>
            <tr>
              <th scope="col">Metric</th>
              {rankedScenarios.map((scenario) => {
                const roles = buildScenarioRoles(
                  scenario,
                  currentChoice,
                  baseline
                );
                return (
                  <th key={scenario.id} scope="col">
                    <span>{scenario.name}</span>
                    <small>{roles.join(" | ")}</small>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Cost</th>
              {rankedScenarios.map((scenario) => (
                <td key={`${scenario.id}-cost`}>
                  {formatCurrency(scenario.snapshot.estimated_trip_total)}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Duration</th>
              {rankedScenarios.map((scenario) => (
                <td key={`${scenario.id}-duration`}>
                  {formatDuration(scenario.snapshot.duration_minutes)}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Stops</th>
              {rankedScenarios.map((scenario) => (
                <td key={`${scenario.id}-stops`}>
                  {formatStops(scenario.snapshot.stops)}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Preference fit</th>
              {rankedScenarios.map((scenario) => (
                <td key={`${scenario.id}-fit`}>
                  {scenario.snapshot.fit_label ?? "Not available"}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Key trade-off</th>
              {rankedScenarios.map((scenario) => (
                <td key={`${scenario.id}-tradeoff`}>
                  {buildTradeoffSummary(scenario, comparisonAnchor)}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Baseline delta</th>
              {rankedScenarios.map((scenario) => (
                <td key={`${scenario.id}-baseline`}>
                  {baseline
                    ? buildTradeoffSummary(scenario, baseline)
                    : "No baseline set"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </section>

      <div className="comparison-grid" role="list" aria-label="Saved scenario comparison">
        {rankedScenarios.map((scenario) => {
          const delta = baseline ? buildWhatChangedLines(scenario, baseline) : [];
          const isBaseline = baseline ? scenario.id === baseline.id : false;
          const isCurrentChoice = currentChoice ? scenario.id === currentChoice.id : false;
          const signals = buildSignals(
            scenario.id,
            presetWinners.lowest,
            presetWinners.balance,
            presetWinners.comfort,
            valueWinner
          );

          return (
            <article
              key={scenario.id}
              className={`comparison-card ${isBaseline ? "comparison-card-baseline" : ""}`}
              role="listitem"
            >
              <h4>{scenario.name}</h4>
              <p className="source-badge">
                {buildScenarioRoles(scenario, currentChoice, baseline).join(" | ")}
              </p>
              {signals.length > 0 ? (
                <p className="status-note">Signals: {signals.join(" | ")}</p>
              ) : null}
              <p>
                {scenarioRouteSummary(scenario)}
              </p>
              <p>
                {scenarioTravelers(scenario)} travelers • {scenarioRooms(scenario)} rooms
              </p>
              {scenarioDateRangeLabel(scenario) ? <p>{scenarioDateRangeLabel(scenario)}</p> : null}
              <p>Type: {scenario.journey_kind === "MULTI_CITY" ? "Multi-City" : "Single Trip"}</p>
              {scenario.snapshot.leg_count !== null || scenario.snapshot.stay_count !== null ? (
                <p>
                  {scenario.snapshot.leg_count ?? 0} leg(s) • {scenario.snapshot.stay_count ?? 0} stay(s)
                </p>
              ) : null}
              <p>Priority: {formatPriority(scenario.scenario.priority)}</p>
              <p>
                Budget: {scenario.scenario.budget_limit !== null ? `INR ${Math.round(scenario.scenario.budget_limit).toLocaleString()}` : "No limit"}
              </p>
              <p>
                Estimated total: {scenario.snapshot.estimated_trip_total !== null ? `INR ${Math.round(scenario.snapshot.estimated_trip_total).toLocaleString()}` : "Not available"}
              </p>
              <p>Duration: {formatDuration(scenario.snapshot.duration_minutes)}</p>
              <p>Stops: {formatStops(scenario.snapshot.stops)}</p>
              <p>Fit: {scenario.snapshot.fit_label ?? "Not available"}</p>
              {baseline && !isBaseline ? (
                <div className="comparison-delta-list" aria-label="What changed from baseline">
                  {delta.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              ) : null}
              {!baseline && !isCurrentChoice ? (
                <p className="status-note">Set a baseline to see direct deltas for this alternative.</p>
              ) : null}
            </article>
          );
        })}
      </div>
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
  if (value === "BEST_VALUE") {
    return "Best Value";
  }
  return "Balanced";
}

function buildSignals(
  scenarioId: string,
  lowestId: string | null,
  balanceId: string | null,
  comfortId: string | null,
  valueId: string | null
): string[] {
  const result: string[] = [];
  if (scenarioId === lowestId) {
    result.push("Lowest Cost");
  }
  if (scenarioId === balanceId) {
    result.push("Best Balance");
  }
  if (scenarioId === comfortId) {
    result.push("Comfort");
  }
  if (scenarioId === valueId) {
    result.push("Best Value");
  }
  return result;
}

function buildWorkspaceDecisionBrief(
  rankedScenarios: SavedScenarioDefinition[],
  baseline: SavedScenarioDefinition | null,
  presetLabel: string,
  presetWinners: { lowest: string | null; balance: string | null; comfort: string | null },
  valueWinner: string | null
): { primaryLabel: string; why: string; tradeoffs: string[] } {
  const primary = rankedScenarios[0];
  if (!primary) {
    return {
      primaryLabel: "Decision summary is not available yet",
      why: "Save and compare at least two scenarios to generate a decision brief.",
      tradeoffs: [],
    };
  }

  const labels: string[] = [];
  if (primary.id === presetWinners.lowest) {
    labels.push("Lowest Cost");
  }
  if (primary.id === presetWinners.balance) {
    labels.push("Best Balance");
  }
  if (primary.id === presetWinners.comfort) {
    labels.push("Comfort");
  }
  if (primary.id === valueWinner) {
    labels.push("Best Value");
  }

  const signal = labels.length > 0 ? labels.join(" | ") : `Top for ${presetLabel}`;
  const tradeoffs =
    baseline && primary.id === baseline.id
      ? ["This scenario is currently your baseline."]
      : baseline
        ? buildWhatChangedLines(primary, baseline)
        : ["Set a baseline to produce side-by-side baseline deltas."];

  return {
    primaryLabel: signal,
    why: `Selected by ${presetLabel} preset using deterministic tie-break rules over saved scenario metrics.`,
    tradeoffs,
  };
}

function formatCurrency(value: number | null): string {
  if (typeof value !== "number") {
    return "Not captured";
  }
  return `INR ${Math.round(value).toLocaleString()}`;
}

function formatDuration(value: number | null | undefined): string {
  if (typeof value !== "number" || value <= 0) {
    return "Not captured";
  }
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  if (hours <= 0) {
    return `${minutes}m`;
  }
  return `${hours}h ${minutes}m`;
}

function formatStops(value: number | null | undefined): string {
  if (typeof value !== "number" || value < 0) {
    return "Not captured";
  }
  if (value === 0) {
    return "Non-stop";
  }
  return `${value} stop${value === 1 ? "" : "s"}`;
}

function buildScenarioRoles(
  scenario: SavedScenarioDefinition,
  currentChoice: SavedScenarioDefinition | null,
  baseline: SavedScenarioDefinition | null
): string[] {
  const roles: string[] = [];
  if (currentChoice && scenario.id === currentChoice.id) {
    roles.push("Current choice");
  }
  if (baseline && scenario.id === baseline.id) {
    roles.push("Baseline");
  }
  if (roles.length === 0) {
    roles.push("Alternative");
  }
  return roles;
}

function buildTradeoffSummary(
  scenario: SavedScenarioDefinition,
  anchor: SavedScenarioDefinition
): string {
  if (scenario.id === anchor.id) {
    return "Reference scenario";
  }
  return buildWhatChangedLines(scenario, anchor)[0] ?? "No meaningful difference";
}

