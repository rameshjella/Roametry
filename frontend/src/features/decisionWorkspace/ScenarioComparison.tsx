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
}: {
  scenarios: SavedScenarioDefinition[];
  baselineSession: DecisionWorkspaceBaselineSessionRepository;
}) {
  const [baselineId, setBaselineId] = useState<string>("");
  const [preset, setPreset] = useState<DecisionPresetId>("BEST_BALANCE");
  const [baselineStatus, setBaselineStatus] = useState("");

  const comparisonKey = useMemo(
    () => buildBaselineComparisonKey(scenarios.map((item) => item.id)),
    [scenarios]
  );

  const defaultBaseline = useMemo(
    () => rankScenariosByPreset(scenarios, "LOWEST_COST")[0] ?? null,
    [scenarios]
  );

  const presets = useMemo(() => availablePresets(scenarios), [scenarios]);

  useEffect(() => {
    if (!presets.some((item) => item.id === preset)) {
      setPreset("BEST_BALANCE");
    }
  }, [preset, presets]);

  useEffect(() => {
    if (!defaultBaseline) {
      setBaselineId("");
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

    if (!baselineId || !scenarios.some((item) => item.id === baselineId)) {
      setBaselineId(defaultBaseline.id);
      baselineSession.setBaselineId(comparisonKey, defaultBaseline.id);
    }
  }, [baselineId, baselineSession, comparisonKey, defaultBaseline, scenarios]);

  if (scenarios.length < 2) {
    return null;
  }

  const baseline =
    scenarios.find((item) => item.id === baselineId) ?? defaultBaseline ?? scenarios[0];
  const rankedScenarios = rankScenariosByPreset(scenarios, preset);
  const summary = buildDecisionSummary(rankedScenarios, baseline);
  const activePreset = presets.find((item) => item.id === preset) ?? presets[0];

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
        <p className="status-note">Next action: keep comparing, or restore this scenario to continue planning.</p>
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
          Baseline: <strong>{summary.baseline.name}</strong>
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
          value={baseline.id}
          onChange={(event) => {
            setBaselineId(event.target.value);
            baselineSession.setBaselineId(comparisonKey, event.target.value);
            setBaselineStatus("Baseline updated for this session.");
          }}
        >
          {rankedScenarios.map((scenario) => (
            <option key={scenario.id} value={scenario.id}>
              {scenario.name}
            </option>
          ))}
        </select>
      </div>
      <div className="comparison-grid" role="list" aria-label="Saved scenario comparison">
        {rankedScenarios.map((scenario) => {
          const delta = buildWhatChangedLines(scenario, baseline);
          const isBaseline = scenario.id === baseline.id;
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
              {isBaseline ? <p className="source-badge">Baseline</p> : null}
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
              <p>Fit: {scenario.snapshot.fit_label ?? "Not available"}</p>
              {!isBaseline ? (
                <div className="comparison-delta-list" aria-label="What changed from baseline">
                  {delta.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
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
  baseline: SavedScenarioDefinition,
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
    primary.id === baseline.id
      ? ["This scenario is currently your baseline."]
      : buildWhatChangedLines(primary, baseline);

  return {
    primaryLabel: signal,
    why: `Selected by ${presetLabel} preset using deterministic tie-break rules over saved scenario metrics.`,
    tradeoffs,
  };
}
