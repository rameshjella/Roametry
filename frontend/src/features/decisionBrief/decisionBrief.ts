import type {
  ConstraintAwareDecisionFit,
  MultiCityPlanningResponse,
  MultiCityTripOption,
  TripOption,
  TripPlanningResponse,
} from "../../types/trips";

export type DecisionSignalId =
  | "BEST_PREFERENCE_MATCH"
  | "LOWEST_COST"
  | "FASTEST"
  | "FEWEST_STOPS"
  | "BEST_BALANCED_FIT"
  | "TOP_RANKED_ELIGIBLE"
  | "INELIGIBLE"
  | "UNAVAILABLE";

export type BaselineComparisonStatus =
  | "NO_BASELINE"
  | "INCOMPATIBLE"
  | "UNAVAILABLE"
  | "AVAILABLE";

export type DecisionBriefBaselineContext = {
  journey_kind: "SINGLE_TRIP" | "MULTI_CITY";
  option_id: string;
  source_label: string;
};

export type DecisionAlternativeSignal = {
  signal: Exclude<DecisionSignalId, "INELIGIBLE" | "UNAVAILABLE" | "TOP_RANKED_ELIGIBLE">;
  option_id: string;
  label: string;
};

export type DecisionTradeoff = {
  metric: "cost" | "duration" | "stops" | "preference_score";
  compared_to: string;
  direction: "better" | "worse" | "same";
  magnitude: string;
  statement: string;
};

export type DecisionReason = {
  kind: "MUST" | "PREFER" | "AVOID" | "RANKING" | "DATA";
  statement: string;
};

export type DecisionBrief = {
  journey_kind: "SINGLE_TRIP" | "MULTI_CITY";
  selected_option_id: string | null;
  eligible: boolean;
  primary_signal: DecisionSignalId;
  primary_label: string;
  score: number | null;
  score_label: string | null;
  matched_preferences: string[];
  unmet_preferences: string[];
  penalized_preferences: string[];
  hard_constraint_summary: {
    satisfied: number;
    violated: number;
    violations: string[];
  };
  reasons: DecisionReason[];
  tradeoffs: DecisionTradeoff[];
  baseline: {
    status: BaselineComparisonStatus;
    source_label: string | null;
    summary: string;
    details: string[];
  };
  alternatives: DecisionAlternativeSignal[];
  warnings: string[];
  personalization: {
    headline: string;
    details: string[];
  };
};

type Candidate = {
  option_id: string;
  total_cost: number | null;
  duration_minutes: number | null;
  stops: number | null;
  fit_label: string | null;
  score: number | null;
  eligible: boolean;
  matched_preferences: string[];
  missed_preferences: string[];
  avoid_penalties: string[];
  hard_violations: string[];
  ranking_reasons: string[];
};

export function buildSingleTripDecisionBrief(
  response: TripPlanningResponse,
  evaluationMap: Map<string, ConstraintAwareDecisionFit>,
  selectedOptionId: string | null,
  baselineContext?: DecisionBriefBaselineContext | null
): DecisionBrief {
  const candidates = response.trip_options.map((option) =>
    toSingleTripCandidate(option, evaluationMap.get(option.trip_option_id))
  );
  return buildBrief("SINGLE_TRIP", candidates, selectedOptionId, baselineContext ?? null);
}

export function buildMultiCityDecisionBrief(
  response: MultiCityPlanningResponse,
  evaluationMap: Map<string, ConstraintAwareDecisionFit>,
  selectedOptionId: string | null,
  baselineContext?: DecisionBriefBaselineContext | null
): DecisionBrief {
  const candidates = response.trip_options.map((option) =>
    toMultiCityCandidate(option, evaluationMap.get(option.multi_city_option_id))
  );
  return buildBrief("MULTI_CITY", candidates, selectedOptionId, baselineContext ?? null);
}

function toSingleTripCandidate(
  option: TripOption,
  fit: ConstraintAwareDecisionFit | undefined
): Candidate {
  return {
    option_id: option.trip_option_id,
    total_cost: option.pricing_summary.estimated_trip_total,
    duration_minutes: option.flight.duration_minutes,
    stops: option.flight.stops,
    fit_label: option.fit_summary.label,
    score: fit?.score ?? null,
    eligible: fit?.eligible ?? true,
    matched_preferences: fit?.matched_preferences ?? [],
    missed_preferences: fit?.missed_preferences ?? [],
    avoid_penalties: (fit?.avoid_penalties ?? []).map((item) => item.label),
    hard_violations: (fit?.hard_constraints ?? [])
      .filter((item) => !item.satisfied)
      .map((item) => item.label),
    ranking_reasons: fit?.ranking_reasons ?? [],
  };
}

function toMultiCityCandidate(
  option: MultiCityTripOption,
  fit: ConstraintAwareDecisionFit | undefined
): Candidate {
  return {
    option_id: option.multi_city_option_id,
    total_cost: option.pricing_summary.estimated_trip_total,
    duration_minutes: option.legs.reduce((total, leg) => total + leg.flight.duration_minutes, 0),
    stops: option.legs.reduce((total, leg) => total + leg.flight.stops, 0),
    fit_label: option.fit_summary.label,
    score: fit?.score ?? null,
    eligible: fit?.eligible ?? true,
    matched_preferences: fit?.matched_preferences ?? [],
    missed_preferences: fit?.missed_preferences ?? [],
    avoid_penalties: (fit?.avoid_penalties ?? []).map((item) => item.label),
    hard_violations: (fit?.hard_constraints ?? [])
      .filter((item) => !item.satisfied)
      .map((item) => item.label),
    ranking_reasons: fit?.ranking_reasons ?? [],
  };
}

function buildBrief(
  journeyKind: "SINGLE_TRIP" | "MULTI_CITY",
  candidates: Candidate[],
  selectedOptionId: string | null,
  baselineContext: DecisionBriefBaselineContext | null
): DecisionBrief {
  if (candidates.length === 0) {
    return {
      journey_kind: journeyKind,
      selected_option_id: null,
      eligible: false,
      primary_signal: "UNAVAILABLE",
      primary_label: "Decision summary is not available yet",
      score: null,
      score_label: null,
      matched_preferences: [],
      unmet_preferences: [],
      penalized_preferences: [],
      hard_constraint_summary: { satisfied: 0, violated: 0, violations: [] },
      reasons: [{ kind: "DATA", statement: "No comparable options are available yet." }],
      tradeoffs: [],
      baseline: {
        status: "NO_BASELINE",
        source_label: null,
        summary: "Baseline comparison is not available yet.",
        details: ["Save a scenario and set it as your baseline to compare future options."],
      },
      alternatives: [],
      warnings: [],
      personalization: {
        headline: "Based on what you told us, we do not have comparable options yet.",
        details: ["Plan this journey to generate ranked options from your preferences and constraints."],
      },
    };
  }

  const eligible = candidates.filter((item) => item.eligible);
  const bestPreference = bestBy(eligible, (item) => [-(item.score ?? -1), item.total_cost ?? Number.POSITIVE_INFINITY, item.option_id]);
  const lowestCost = bestBy(eligible, (item) => [item.total_cost ?? Number.POSITIVE_INFINITY, -(item.score ?? -1), item.option_id]);
  const fastest = bestBy(eligible, (item) => [item.duration_minutes ?? Number.POSITIVE_INFINITY, -(item.score ?? -1), item.option_id]);
  const fewestStops = bestBy(eligible, (item) => [item.stops ?? Number.POSITIVE_INFINITY, -(item.score ?? -1), item.option_id]);
  const bestBalanced = bestBy(
    eligible,
    (item) => [item.fit_label === "BALANCED" ? 0 : 1, -(item.score ?? -1), item.total_cost ?? Number.POSITIVE_INFINITY, item.option_id]
  );

  const focused =
    candidates.find((item) => item.option_id === selectedOptionId) ??
    bestPreference ??
    lowestCost ??
    candidates[0];

  const alternatives: DecisionAlternativeSignal[] = [];
  if (lowestCost) {
    alternatives.push({ signal: "LOWEST_COST", option_id: lowestCost.option_id, label: "Lowest cost" });
  }
  if (fastest) {
    alternatives.push({ signal: "FASTEST", option_id: fastest.option_id, label: "Fastest" });
  }
  if (fewestStops) {
    alternatives.push({ signal: "FEWEST_STOPS", option_id: fewestStops.option_id, label: "Fewest stops" });
  }
  if (bestPreference && bestPreference.score !== null) {
    alternatives.push({
      signal: "BEST_PREFERENCE_MATCH",
      option_id: bestPreference.option_id,
      label: "Best preference match",
    });
  }
  if (bestBalanced) {
    alternatives.push({
      signal: "BEST_BALANCED_FIT",
      option_id: bestBalanced.option_id,
      label: "Best balanced fit",
    });
  }

  const isFocusedEligible = focused.eligible;
  const signal = resolvePrimarySignal(focused, {
    bestPreference,
    lowestCost,
    fastest,
    fewestStops,
    bestBalanced,
  });

  const reasons: DecisionReason[] = [];
  if (isFocusedEligible) {
    reasons.push({ kind: "MUST", statement: "Meets active must-have constraints." });
  }
  if (focused.score !== null) {
    reasons.push({ kind: "DATA", statement: `Preference score ${focused.score}/100.` });
  }
  focused.matched_preferences.slice(0, 2).forEach((label) => {
    reasons.push({ kind: "PREFER", statement: `Matches preference: ${label}.` });
  });
  focused.avoid_penalties.slice(0, 2).forEach((label) => {
    reasons.push({ kind: "AVOID", statement: `Penalty applied for avoided condition: ${label}.` });
  });
  focused.ranking_reasons.slice(0, 1).forEach((line) => {
    reasons.push({ kind: "RANKING", statement: line });
  });

  if (!isFocusedEligible && focused.hard_violations.length > 0) {
    reasons.unshift({
      kind: "MUST",
      statement: `Ineligible under active must-have constraints (${focused.hard_violations.join(", ")}).`,
    });
  }

  const tradeoffs: DecisionTradeoff[] = [];
  if (lowestCost && focused.total_cost !== null && lowestCost.total_cost !== null && focused.option_id !== lowestCost.option_id) {
    const delta = focused.total_cost - lowestCost.total_cost;
    tradeoffs.push({
      metric: "cost",
      compared_to: lowestCost.option_id,
      direction: delta < 0 ? "better" : delta > 0 ? "worse" : "same",
      magnitude: `INR ${Math.round(Math.abs(delta)).toLocaleString()}`,
      statement:
        delta === 0
          ? "Same cost as the lowest-cost eligible option."
          : delta > 0
            ? `Costs INR ${Math.round(delta).toLocaleString()} more than the lowest-cost eligible option.`
            : `Costs INR ${Math.round(Math.abs(delta)).toLocaleString()} less than the lowest-cost eligible option.`,
    });
  }
  if (fastest && focused.duration_minutes !== null && fastest.duration_minutes !== null && focused.option_id !== fastest.option_id) {
    const delta = focused.duration_minutes - fastest.duration_minutes;
    if (delta !== 0) {
      tradeoffs.push({
        metric: "duration",
        compared_to: fastest.option_id,
        direction: delta < 0 ? "better" : "worse",
        magnitude: formatDuration(Math.abs(delta)),
        statement:
          delta > 0
            ? `${formatDuration(delta)} longer than the fastest eligible option.`
            : `${formatDuration(Math.abs(delta))} faster than the fastest eligible option.`,
      });
    }
  }
  if (fewestStops && focused.stops !== null && fewestStops.stops !== null && focused.option_id !== fewestStops.option_id) {
    const delta = focused.stops - fewestStops.stops;
    if (delta !== 0) {
      tradeoffs.push({
        metric: "stops",
        compared_to: fewestStops.option_id,
        direction: delta < 0 ? "better" : "worse",
        magnitude: `${Math.abs(delta)} stop(s)`,
        statement:
          delta > 0
            ? `${delta} additional stop(s) than the fewest-stop eligible option.`
            : `${Math.abs(delta)} fewer stop(s) than the fewest-stop eligible option.`,
      });
    }
  }
  if (bestPreference && focused.score !== null && bestPreference.score !== null && focused.option_id !== bestPreference.option_id) {
    const delta = focused.score - bestPreference.score;
    if (delta !== 0) {
      tradeoffs.push({
        metric: "preference_score",
        compared_to: bestPreference.option_id,
        direction: delta > 0 ? "better" : "worse",
        magnitude: `${Math.abs(delta)} points`,
        statement:
          delta > 0
            ? `${delta} preference score point(s) higher than the best preference-match benchmark.`
            : `${Math.abs(delta)} preference score point(s) lower than the best preference-match benchmark.`,
      });
    }
  }

  const warnings: string[] = [];
  if (!isFocusedEligible) {
    warnings.push("This option is ineligible under active must-have constraints.");
  }
  if (focused.missed_preferences.length > 0) {
    warnings.push(`Unmet preferences: ${focused.missed_preferences.join(", ")}.`);
  }

  const baseline = buildBaselineComparison(journeyKind, focused, candidates, baselineContext);
  const personalization = buildPersonalizationNarrative(focused, signal);

  return {
    journey_kind: journeyKind,
    selected_option_id: focused.option_id,
    eligible: isFocusedEligible,
    primary_signal: signal.id,
    primary_label: signal.label,
    score: focused.score,
    score_label: focused.score !== null ? `${focused.score}/100` : null,
    matched_preferences: focused.matched_preferences,
    unmet_preferences: focused.missed_preferences,
    penalized_preferences: focused.avoid_penalties,
    hard_constraint_summary: {
      satisfied: focused.hard_violations.length === 0 ? 1 : 0,
      violated: focused.hard_violations.length,
      violations: focused.hard_violations,
    },
    reasons,
    tradeoffs,
    baseline: {
      status: baseline.status,
      source_label: baseline.source_label,
      summary: baseline.summary,
      details: baseline.details,
    },
    alternatives,
    warnings,
    personalization,
  };
}

function buildPersonalizationNarrative(
  focused: Candidate,
  signal: { id: DecisionSignalId; label: string }
): { headline: string; details: string[] } {
  const details: string[] = [];

  if (focused.matched_preferences.length > 0) {
    details.push(`Matched preferences: ${focused.matched_preferences.slice(0, 3).join(", ")}.`);
  }
  if (focused.missed_preferences.length > 0) {
    details.push(
      `Not all preferred signals are met yet: ${focused.missed_preferences.slice(0, 3).join(", ")}.`
    );
  }
  if (focused.avoid_penalties.length > 0) {
    details.push(
      `Avoid penalties lowered fit for: ${focused.avoid_penalties.slice(0, 3).join(", ")}.`
    );
  }
  if (focused.ranking_reasons.length > 0) {
    details.push(`Ranking logic: ${focused.ranking_reasons[0]}`);
  }

  if (!focused.eligible) {
    const blockedBy =
      focused.hard_violations.length > 0
        ? focused.hard_violations.slice(0, 3).join(", ")
        : "must-have requirements";
    details.unshift(`Most restrictive requirement(s): ${blockedBy}.`);
    return {
      headline:
        "Based on what you told us, this option is currently excluded by your must-have constraints.",
      details,
    };
  }

  const headline =
    signal.id === "BEST_PREFERENCE_MATCH"
      ? "Based on what you told us, this is the strongest preference match among eligible options."
      : signal.id === "LOWEST_COST"
        ? "Based on what you told us, this is the lowest-cost eligible option."
        : signal.id === "FEWEST_STOPS"
          ? "Based on what you told us, this is the best fit when fewer stops matter most."
          : signal.id === "BEST_BALANCED_FIT"
            ? "Based on what you told us, this best balances cost, fit, and duration signals."
            : `Based on what you told us, this option is recommended as ${signal.label.toLowerCase()}.`;

  return {
    headline,
    details,
  };
}

function buildBaselineComparison(
  journeyKind: "SINGLE_TRIP" | "MULTI_CITY",
  focused: Candidate,
  candidates: Candidate[],
  baselineContext: DecisionBriefBaselineContext | null
): {
  status: BaselineComparisonStatus;
  source_label: string | null;
  summary: string;
  details: string[];
} {
  if (!baselineContext) {
    return {
      status: "NO_BASELINE",
      source_label: null,
      summary: "Baseline comparison is not available yet.",
      details: ["Save a scenario and set it as your baseline to compare future options."],
    };
  }

  if (baselineContext.journey_kind !== journeyKind) {
    return {
      status: "INCOMPATIBLE",
      source_label: baselineContext.source_label,
      summary: "Baseline comparison is unavailable because the baseline journey type is not compatible.",
      details: ["Use a baseline from the same journey type to compare trade-offs."],
    };
  }

  const baselineCandidate = candidates.find((item) => item.option_id === baselineContext.option_id);
  if (!baselineCandidate) {
    return {
      status: "UNAVAILABLE",
      source_label: baselineContext.source_label,
      summary: "Baseline comparison is temporarily unavailable after recalculation.",
      details: ["The saved baseline option is no longer available in the current result set."],
    };
  }

  if (baselineCandidate.option_id === focused.option_id) {
    return {
      status: "AVAILABLE",
      source_label: baselineContext.source_label,
      summary: "You are currently viewing the baseline option.",
      details: ["Select another option to view trade-offs against this baseline."],
    };
  }

  const details: string[] = [];
  const costLine = formatBaselineDeltaCost(focused, baselineCandidate);
  if (costLine) {
    details.push(costLine);
  }
  const durationLine = formatBaselineDeltaDuration(focused, baselineCandidate);
  if (durationLine) {
    details.push(durationLine);
  }
  const stopsLine = formatBaselineDeltaStops(focused, baselineCandidate);
  if (stopsLine) {
    details.push(stopsLine);
  }
  const scoreLine = formatBaselineDeltaScore(focused, baselineCandidate);
  if (scoreLine) {
    details.push(scoreLine);
  }

  return {
    status: "AVAILABLE",
    source_label: baselineContext.source_label,
    summary: "Compared with your baseline",
    details:
      details.length > 0
        ? details
        : ["No measurable differences are available for the current option and baseline."],
  };
}

function formatBaselineDeltaCost(current: Candidate, baseline: Candidate): string | null {
  if (current.total_cost === null || baseline.total_cost === null) {
    return null;
  }
  const delta = current.total_cost - baseline.total_cost;
  if (delta === 0) {
    return "Same estimated total cost as baseline.";
  }
  if (delta < 0) {
    return `INR ${Math.round(Math.abs(delta)).toLocaleString()} lower estimated total cost than baseline.`;
  }
  return `INR ${Math.round(delta).toLocaleString()} higher estimated total cost than baseline.`;
}

function formatBaselineDeltaDuration(current: Candidate, baseline: Candidate): string | null {
  if (current.duration_minutes === null || baseline.duration_minutes === null) {
    return null;
  }
  const delta = current.duration_minutes - baseline.duration_minutes;
  if (delta === 0) {
    return "Same total duration as baseline.";
  }
  if (delta < 0) {
    return `${formatDuration(Math.abs(delta))} faster than baseline.`;
  }
  return `${formatDuration(delta)} slower than baseline.`;
}

function formatBaselineDeltaStops(current: Candidate, baseline: Candidate): string | null {
  if (current.stops === null || baseline.stops === null) {
    return null;
  }
  const delta = current.stops - baseline.stops;
  if (delta === 0) {
    return "Same number of stops as baseline.";
  }
  if (delta < 0) {
    return `${Math.abs(delta)} fewer stop(s) than baseline.`;
  }
  return `${delta} additional stop(s) than baseline.`;
}

function formatBaselineDeltaScore(current: Candidate, baseline: Candidate): string | null {
  if (current.score === null || baseline.score === null) {
    return null;
  }
  const delta = current.score - baseline.score;
  if (delta === 0) {
    return "Same preference score as baseline.";
  }
  if (delta > 0) {
    return `${delta} preference score point(s) higher than baseline.`;
  }
  return `${Math.abs(delta)} preference score point(s) lower than baseline.`;
}

function resolvePrimarySignal(
  focused: Candidate,
  pools: {
    bestPreference: Candidate | null;
    lowestCost: Candidate | null;
    fastest: Candidate | null;
    fewestStops: Candidate | null;
    bestBalanced: Candidate | null;
  }
): { id: DecisionSignalId; label: string } {
  if (!focused.eligible) {
    return {
      id: "INELIGIBLE",
      label: "Ineligible under active must-have constraints",
    };
  }

  if (pools.bestPreference && focused.option_id === pools.bestPreference.option_id && focused.score !== null) {
    return { id: "BEST_PREFERENCE_MATCH", label: "Best preference match" };
  }
  if (pools.lowestCost && focused.option_id === pools.lowestCost.option_id) {
    return { id: "LOWEST_COST", label: "Lowest-cost eligible option" };
  }
  if (pools.fastest && focused.option_id === pools.fastest.option_id) {
    return { id: "FASTEST", label: "Fastest eligible option" };
  }
  if (pools.fewestStops && focused.option_id === pools.fewestStops.option_id) {
    return { id: "FEWEST_STOPS", label: "Fewest-stop eligible option" };
  }
  if (pools.bestBalanced && focused.option_id === pools.bestBalanced.option_id) {
    return { id: "BEST_BALANCED_FIT", label: "Best balanced fit" };
  }

  return { id: "TOP_RANKED_ELIGIBLE", label: "Top-ranked eligible option" };
}

function bestBy<T>(items: T[], keyFn: (item: T) => Array<number | string>): T | null {
  if (items.length === 0) {
    return null;
  }
  return [...items].sort((left, right) => tupleCompare(keyFn(left), keyFn(right)))[0];
}

function tupleCompare(left: Array<number | string>, right: Array<number | string>): number {
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const leftValue = left[index] ?? "";
    const rightValue = right[index] ?? "";

    if (typeof leftValue === "string" || typeof rightValue === "string") {
      const byText = String(leftValue).localeCompare(String(rightValue));
      if (byText !== 0) {
        return byText;
      }
      continue;
    }

    const diff = leftValue - rightValue;
    if (diff !== 0) {
      return diff;
    }
  }
  return 0;
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (hours === 0) {
    return `${remaining}m`;
  }
  if (remaining === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${remaining}m`;
}
