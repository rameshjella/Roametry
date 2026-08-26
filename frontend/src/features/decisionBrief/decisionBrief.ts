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
    summary: string;
  };
  alternatives: DecisionAlternativeSignal[];
  warnings: string[];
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
  selectedOptionId: string | null
): DecisionBrief {
  const candidates = response.trip_options.map((option) =>
    toSingleTripCandidate(option, evaluationMap.get(option.trip_option_id))
  );
  return buildBrief("SINGLE_TRIP", candidates, selectedOptionId);
}

export function buildMultiCityDecisionBrief(
  response: MultiCityPlanningResponse,
  evaluationMap: Map<string, ConstraintAwareDecisionFit>,
  selectedOptionId: string | null
): DecisionBrief {
  const candidates = response.trip_options.map((option) =>
    toMultiCityCandidate(option, evaluationMap.get(option.multi_city_option_id))
  );
  return buildBrief("MULTI_CITY", candidates, selectedOptionId);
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
  selectedOptionId: string | null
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
        summary: "No baseline is currently available for this decision summary.",
      },
      alternatives: [],
      warnings: [],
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
      status: "NO_BASELINE",
      summary: "No baseline is currently available for this decision summary.",
    },
    alternatives,
    warnings,
  };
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
