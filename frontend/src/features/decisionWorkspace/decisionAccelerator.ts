import {
  scenarioRooms,
  scenarioRouteSummary,
  scenarioTravelers,
  type SavedScenarioDefinition,
} from "./types";

export type DecisionPresetId =
  | "LOWEST_COST"
  | "BEST_BALANCE"
  | "COMFORT"
  | "BEST_VALUE";

export type DecisionPresetDefinition = {
  id: DecisionPresetId;
  label: string;
  description: string;
  explanation: string;
};

export const PRESET_DEFINITIONS: DecisionPresetDefinition[] = [
  {
    id: "LOWEST_COST",
    label: "Lowest Cost",
    description: "Prioritizes lower estimated trip cost.",
    explanation:
      "Ranks selected trips by estimated total, then flight total, hotel total, name, and id.",
  },
  {
    id: "BEST_BALANCE",
    label: "Best Balance",
    description: "Prioritizes balanced fit signals, then lower estimated cost.",
    explanation:
      "Prefers BALANCED fit labels, then lower estimated total with deterministic tie-breakers.",
  },
  {
    id: "COMFORT",
    label: "Comfort",
    description: "Prioritizes comfort fit signals, then cost.",
    explanation:
      "Prefers COMFORT fit labels and comfort priority, then total cost with deterministic tie-breakers.",
  },
  {
    id: "BEST_VALUE",
    label: "Best Value",
    description: "Prioritizes value fit signals, then lower estimated cost.",
    explanation:
      "Uses VALUE fit labels from canonical trip output, then lower estimated total and deterministic tie-breakers.",
  },
];

export type DecisionSummary = {
  cheapest: SavedScenarioDefinition | null;
  bestBalance: SavedScenarioDefinition | null;
  mostComfortable: SavedScenarioDefinition | null;
  baseline: SavedScenarioDefinition;
  lowVsHighDifference: string | null;
  majorTradeoff: string;
};

export function availablePresets(
  scenarios: SavedScenarioDefinition[]
): DecisionPresetDefinition[] {
  const hasValueSignal = scenarios.some((item) => item.snapshot.fit_label === "VALUE");
  return PRESET_DEFINITIONS.filter(
    (item) => item.id !== "BEST_VALUE" || hasValueSignal
  );
}

export function rankScenariosByPreset(
  scenarios: SavedScenarioDefinition[],
  preset: DecisionPresetId
): SavedScenarioDefinition[] {
  const ranked = [...scenarios];
  ranked.sort((left, right) => compareByPreset(left, right, preset));
  return ranked;
}

export function buildDecisionSummary(
  scenarios: SavedScenarioDefinition[],
  baseline: SavedScenarioDefinition
): DecisionSummary {
  const cheapest = rankScenariosByPreset(scenarios, "LOWEST_COST")[0] ?? null;
  const bestBalance = rankScenariosByPreset(scenarios, "BEST_BALANCE")[0] ?? null;
  const mostComfortable = rankScenariosByPreset(scenarios, "COMFORT")[0] ?? null;

  const totals = scenarios
    .map((item) => item.snapshot.estimated_trip_total)
    .filter((value): value is number => typeof value === "number");

  const lowVsHighDifference =
    totals.length > 1
      ? `INR ${Math.round(Math.max(...totals) - Math.min(...totals)).toLocaleString()}`
      : null;

  const majorTradeoff = buildMajorTradeoff(cheapest, mostComfortable, bestBalance);

  return {
    cheapest,
    bestBalance,
    mostComfortable,
    baseline,
    lowVsHighDifference,
    majorTradeoff,
  };
}

export function buildWhatChangedLines(
  scenario: SavedScenarioDefinition,
  baseline: SavedScenarioDefinition
): string[] {
  const lines: string[] = [];
  const scenarioTotal = scenario.snapshot.estimated_trip_total;
  const baselineTotal = baseline.snapshot.estimated_trip_total;

  if (typeof scenarioTotal === "number" && typeof baselineTotal === "number") {
    const diff = scenarioTotal - baselineTotal;
    if (diff !== 0) {
      const absolute = `INR ${Math.round(Math.abs(diff)).toLocaleString()}`;
      const direction = diff < 0 ? "less" : "more";
      const percent =
        baselineTotal > 0
          ? ` (${Math.abs((diff / baselineTotal) * 100).toFixed(1)}% ${diff < 0 ? "lower" : "higher"})`
          : "";
      lines.push(`${absolute} ${direction} than your baseline${percent}`);
    } else {
      lines.push("Same estimated total as your baseline");
    }
  }

  const travelersDiff = scenarioTravelers(scenario) - scenarioTravelers(baseline);
  if (travelersDiff !== 0) {
    lines.push(
      `${Math.abs(travelersDiff)} ${Math.abs(travelersDiff) === 1 ? "traveler" : "travelers"} ${travelersDiff < 0 ? "fewer" : "more"}`
    );
  }

  const roomsDiff = scenarioRooms(scenario) - scenarioRooms(baseline);
  if (roomsDiff !== 0) {
    lines.push(`${Math.abs(roomsDiff)} ${Math.abs(roomsDiff) === 1 ? "room" : "rooms"} ${roomsDiff < 0 ? "fewer" : "more"}`);
  }

  if (scenario.scenario.priority !== baseline.scenario.priority) {
    lines.push(
      `${formatPriority(scenario.scenario.priority)} priority instead of ${formatPriority(baseline.scenario.priority)}`
    );
  }

  if (scenario.scenario.budget_limit !== baseline.scenario.budget_limit) {
    lines.push(formatBudgetDelta(scenario.scenario.budget_limit, baseline.scenario.budget_limit));
  }

  if (scenario.snapshot.fit_label !== baseline.snapshot.fit_label) {
    lines.push(
      `Fit: ${scenario.snapshot.fit_label ?? "Not available"} vs ${baseline.snapshot.fit_label ?? "Not available"}`
    );
  }

  const scenarioRoute = scenarioRouteSummary(scenario);
  const baselineRoute = scenarioRouteSummary(baseline);
  if (scenarioRoute !== baselineRoute) {
    lines.push(`Journey changed: ${scenarioRoute}`);
  }

  if (
    scenario.snapshot.leg_count !== baseline.snapshot.leg_count &&
    scenario.snapshot.leg_count !== null &&
    baseline.snapshot.leg_count !== null
  ) {
    lines.push(`${scenario.snapshot.leg_count}-leg journey vs ${baseline.snapshot.leg_count}-leg journey`);
  }

  if (
    scenario.snapshot.stay_count !== baseline.snapshot.stay_count &&
    scenario.snapshot.stay_count !== null &&
    baseline.snapshot.stay_count !== null
  ) {
    const diff = scenario.snapshot.stay_count - baseline.snapshot.stay_count;
    lines.push(
      `${Math.abs(diff)} ${Math.abs(diff) === 1 ? "hotel stay" : "hotel stays"} ${diff > 0 ? "more" : "fewer"}`
    );
  }

  return lines.length > 0 ? lines : ["No meaningful difference from your baseline"];
}

function compareByPreset(
  left: SavedScenarioDefinition,
  right: SavedScenarioDefinition,
  preset: DecisionPresetId
): number {
  if (preset === "LOWEST_COST") {
    return tupleCompare(
      [
        numericOrInfinity(left.snapshot.estimated_trip_total),
        numericOrInfinity(left.snapshot.flight_total),
        numericOrInfinity(left.snapshot.hotel_total),
      ],
      [
        numericOrInfinity(right.snapshot.estimated_trip_total),
        numericOrInfinity(right.snapshot.flight_total),
        numericOrInfinity(right.snapshot.hotel_total),
      ],
      left,
      right
    );
  }

  if (preset === "BEST_BALANCE") {
    return tupleCompare(
      [
        labelScore(left.snapshot.fit_label, "BALANCED"),
        priorityScore(left.scenario.priority, "BALANCED"),
        numericOrInfinity(left.snapshot.estimated_trip_total),
      ],
      [
        labelScore(right.snapshot.fit_label, "BALANCED"),
        priorityScore(right.scenario.priority, "BALANCED"),
        numericOrInfinity(right.snapshot.estimated_trip_total),
      ],
      left,
      right
    );
  }

  if (preset === "COMFORT") {
    return tupleCompare(
      [
        labelScore(left.snapshot.fit_label, "COMFORT"),
        priorityScore(left.scenario.priority, "COMFORT"),
        -numericOrInfinity(left.snapshot.hotel_total),
        numericOrInfinity(left.snapshot.estimated_trip_total),
      ],
      [
        labelScore(right.snapshot.fit_label, "COMFORT"),
        priorityScore(right.scenario.priority, "COMFORT"),
        -numericOrInfinity(right.snapshot.hotel_total),
        numericOrInfinity(right.snapshot.estimated_trip_total),
      ],
      left,
      right
    );
  }

  return tupleCompare(
    [
      labelScore(left.snapshot.fit_label, "VALUE"),
      numericOrInfinity(left.snapshot.estimated_trip_total),
      numericOrInfinity(left.snapshot.flight_total),
    ],
    [
      labelScore(right.snapshot.fit_label, "VALUE"),
      numericOrInfinity(right.snapshot.estimated_trip_total),
      numericOrInfinity(right.snapshot.flight_total),
    ],
    left,
    right
  );
}

function tupleCompare(
  leftTuple: number[],
  rightTuple: number[],
  leftScenario: SavedScenarioDefinition,
  rightScenario: SavedScenarioDefinition
): number {
  for (let index = 0; index < leftTuple.length; index += 1) {
    const diff = leftTuple[index] - rightTuple[index];
    if (diff !== 0) {
      return diff;
    }
  }

  const byName = leftScenario.name.localeCompare(rightScenario.name);
  if (byName !== 0) {
    return byName;
  }

  return leftScenario.id.localeCompare(rightScenario.id);
}

function buildMajorTradeoff(
  cheapest: SavedScenarioDefinition | null,
  comfort: SavedScenarioDefinition | null,
  bestBalance: SavedScenarioDefinition | null
): string {
  if (
    cheapest &&
    comfort &&
    cheapest.id !== comfort.id &&
    typeof cheapest.snapshot.estimated_trip_total === "number" &&
    typeof comfort.snapshot.estimated_trip_total === "number"
  ) {
    const diff = comfort.snapshot.estimated_trip_total - cheapest.snapshot.estimated_trip_total;
    if (diff > 0) {
      return `${comfort.name} costs INR ${Math.round(diff).toLocaleString()} more than ${cheapest.name} for stronger comfort signals.`;
    }
  }

  if (bestBalance && cheapest && bestBalance.id !== cheapest.id) {
    return `${bestBalance.name} balances cost and fit differently than the cheapest option.`;
  }

  return "Selected options are closely aligned for this comparison.";
}

function formatBudgetDelta(
  scenarioBudget: number | null,
  baselineBudget: number | null
): string {
  if (scenarioBudget === null && baselineBudget !== null) {
    return "Budget removed vs baseline";
  }
  if (scenarioBudget !== null && baselineBudget === null) {
    return `Budget set to INR ${Math.round(scenarioBudget).toLocaleString()} (baseline had no limit)`;
  }
  if (scenarioBudget !== null && baselineBudget !== null) {
    const diff = scenarioBudget - baselineBudget;
    if (diff === 0) {
      return "Budget unchanged";
    }
    return `${diff > 0 ? "INR" : "INR"} ${Math.round(Math.abs(diff)).toLocaleString()} ${diff > 0 ? "higher" : "lower"} budget than baseline`;
  }
  return "Budget unchanged";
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
  return "Best Balance";
}

function labelScore(
  label: SavedScenarioDefinition["snapshot"]["fit_label"],
  target: "VALUE" | "BALANCED" | "COMFORT"
): number {
  if (label === target) {
    return 0;
  }
  if (label === null) {
    return 2;
  }
  return 1;
}

function priorityScore(priority: string, target: "BALANCED" | "COMFORT"): number {
  return priority === target ? 0 : 1;
}

function numericOrInfinity(value: number | null): number {
  return typeof value === "number" ? value : Number.POSITIVE_INFINITY;
}
