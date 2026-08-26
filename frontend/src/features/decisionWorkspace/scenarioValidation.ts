import type {
  MultiCityTripRequest,
  TravelPreferenceProfile,
  TripPlanningRequest,
} from "../../types/trips";
import {
  DECISION_WORKSPACE_SCHEMA_VERSION,
  type DecisionScenarioAdjustments,
  type SaveScenarioInput,
  type SavedScenarioBase,
  type SavedScenarioDefinition,
  type SavedScenarioSnapshot,
} from "./types";

export const MAX_SCENARIO_NAME_LENGTH = 80;

export class ScenarioValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScenarioValidationError";
  }
}

export function normalizeScenarioName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function validateScenarioName(name: string): void {
  const normalized = normalizeScenarioName(name);
  if (!normalized) {
    throw new ScenarioValidationError("Scenario name is required.");
  }
  if (normalized.length > MAX_SCENARIO_NAME_LENGTH) {
    throw new ScenarioValidationError(
      `Scenario name must be ${MAX_SCENARIO_NAME_LENGTH} characters or fewer.`
    );
  }
}

export function isTripPlanningRequest(value: unknown): value is TripPlanningRequest {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.origin === "string" &&
    typeof candidate.destination === "string" &&
    typeof candidate.departure_date === "string" &&
    typeof candidate.return_date === "string" &&
    typeof candidate.travelers === "number" &&
    typeof candidate.rooms === "number" &&
    (candidate.trip_type === "ROUND_TRIP" || candidate.trip_type === "ONE_WAY")
  );
}

function isDecisionScenarioPriority(value: unknown): boolean {
  return (
    value === "LOWEST_COST" ||
    value === "BALANCED" ||
    value === "COMFORT" ||
    value === "BEST_VALUE"
  );
}

export function isScenarioAdjustments(value: unknown): value is DecisionScenarioAdjustments {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const travelersValid = candidate.travelers === null || typeof candidate.travelers === "number";
  const roomsValid = candidate.rooms === null || typeof candidate.rooms === "number";
  const budgetValid = candidate.budget_limit === null || typeof candidate.budget_limit === "number";
  const priorityValid = isDecisionScenarioPriority(candidate.priority);

  return travelersValid && roomsValid && budgetValid && priorityValid;
}

export function isMultiCityTripRequest(value: unknown): value is MultiCityTripRequest {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.travelers !== "number" ||
    typeof candidate.rooms !== "number" ||
    (candidate.trip_type !== "ONE_WAY" && candidate.trip_type !== "ROUND_TRIP") ||
    !isDecisionScenarioPriority(candidate.priority)
  ) {
    return false;
  }

  if (!(candidate.budget_limit === null || typeof candidate.budget_limit === "number")) {
    return false;
  }

  if (!Array.isArray(candidate.legs) || candidate.legs.length < 2) {
    return false;
  }
  if (!Array.isArray(candidate.stays) || candidate.stays.length < 1) {
    return false;
  }

  const legsValid = candidate.legs.every((leg) => {
    if (!leg || typeof leg !== "object") {
      return false;
    }
    const row = leg as Record<string, unknown>;
    return (
      typeof row.sequence === "number" &&
      typeof row.origin === "string" &&
      typeof row.destination === "string" &&
      typeof row.departure_date === "string"
    );
  });

  if (!legsValid) {
    return false;
  }

  return candidate.stays.every((stay) => {
    if (!stay || typeof stay !== "object") {
      return false;
    }
    const row = stay as Record<string, unknown>;
    return (
      typeof row.sequence === "number" &&
      typeof row.destination === "string" &&
      typeof row.check_in_date === "string" &&
      typeof row.check_out_date === "string" &&
      (row.travelers === null || typeof row.travelers === "number") &&
      (row.rooms === null || typeof row.rooms === "number")
    );
  });
}

export function isScenarioSnapshot(value: unknown): value is SavedScenarioSnapshot {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.best_trip_option_id === null ||
      typeof candidate.best_trip_option_id === "string") &&
    (candidate.estimated_trip_total === null ||
      typeof candidate.estimated_trip_total === "number") &&
    (candidate.flight_total === null || typeof candidate.flight_total === "number") &&
    (candidate.hotel_total === null || typeof candidate.hotel_total === "number") &&
    (candidate.duration_minutes === undefined ||
      candidate.duration_minutes === null ||
      typeof candidate.duration_minutes === "number") &&
    (candidate.stops === undefined ||
      candidate.stops === null ||
      typeof candidate.stops === "number") &&
    (candidate.fit_label === null ||
      candidate.fit_label === "VALUE" ||
      candidate.fit_label === "BALANCED" ||
      candidate.fit_label === "COMFORT") &&
    typeof candidate.currency === "string" &&
    (candidate.route_summary === undefined || candidate.route_summary === null || typeof candidate.route_summary === "string") &&
    (candidate.leg_count === undefined || candidate.leg_count === null || typeof candidate.leg_count === "number") &&
    (candidate.stay_count === undefined || candidate.stay_count === null || typeof candidate.stay_count === "number")
  );
}

function isTravelPreferenceProfile(value: unknown): value is TravelPreferenceProfile {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const hard = candidate.hard_constraints as Record<string, unknown> | undefined;
  if (!hard || typeof hard !== "object") {
    return false;
  }

  const numberOrNull = (item: unknown): boolean => item === null || typeof item === "number";
  if (
    !numberOrNull(hard.maximum_budget_inr) ||
    !numberOrNull(hard.maximum_flight_stops) ||
    !numberOrNull(hard.maximum_hotel_nightly_price) ||
    !numberOrNull(hard.minimum_hotel_rating) ||
    !numberOrNull(hard.maximum_flight_duration_minutes) ||
    !numberOrNull(hard.maximum_rooms)
  ) {
    return false;
  }

  if (
    !(candidate.priority === null ||
      candidate.priority === undefined ||
      candidate.priority === "LOWEST_COST" ||
      candidate.priority === "BALANCED" ||
      candidate.priority === "COMFORT" ||
      candidate.priority === "BEST_VALUE")
  ) {
    return false;
  }

  if (!Array.isArray(candidate.soft_preferences) || !Array.isArray(candidate.avoid_preferences)) {
    return false;
  }

  const validImportance = (item: unknown) => item === "LOW" || item === "MEDIUM" || item === "HIGH";
  const validSoft = new Set([
    "LOWER_TOTAL_COST",
    "FEWER_STOPS",
    "SHORTER_FLIGHT",
    "LOWER_HOTEL_COST",
    "HIGHER_HOTEL_RATING",
    "BETTER_LOCATION",
    "BEST_VALUE",
    "COMFORT",
    "BALANCED_TRIP",
  ]);
  const validAvoid = new Set([
    "AVOID_STOPS",
    "AVOID_LONG_FLIGHTS",
    "AVOID_EXPENSIVE_HOTELS",
    "AVOID_LOW_RATED_HOTELS",
    "AVOID_OVERNIGHT_FLIGHTS",
  ]);

  const softValid = candidate.soft_preferences.every((item) => {
    if (!item || typeof item !== "object") {
      return false;
    }
    const row = item as Record<string, unknown>;
    return validSoft.has(String(row.preference_id)) && validImportance(row.importance);
  });
  if (!softValid) {
    return false;
  }

  return candidate.avoid_preferences.every((item) => {
    if (!item || typeof item !== "object") {
      return false;
    }
    const row = item as Record<string, unknown>;
    return validAvoid.has(String(row.preference_id)) && validImportance(row.importance);
  });
}

type LegacySavedScenarioDefinition = Omit<SavedScenarioBase, "schema_version"> & {
  schema_version: number;
  base_request: TripPlanningRequest;
};

function isLegacySavedScenario(value: unknown): value is LegacySavedScenarioDefinition {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.schema_version === "number" &&
    typeof candidate.name === "string" &&
    isTripPlanningRequest(candidate.base_request) &&
    isScenarioAdjustments(candidate.scenario) &&
    Array.isArray(candidate.selected_option_ids) &&
    candidate.selected_option_ids.every((item) => typeof item === "string") &&
    isScenarioSnapshot(candidate.snapshot) &&
    typeof candidate.created_at === "string" &&
    typeof candidate.updated_at === "string"
  );
}

function isSavedScenarioV2(value: unknown): value is SavedScenarioDefinition {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const baseValid =
    typeof candidate.id === "string" &&
    typeof candidate.schema_version === "number" &&
    typeof candidate.name === "string" &&
    isScenarioAdjustments(candidate.scenario) &&
    Array.isArray(candidate.selected_option_ids) &&
    candidate.selected_option_ids.every((item) => typeof item === "string") &&
    isScenarioSnapshot(candidate.snapshot) &&
    (candidate.preferences === undefined || isTravelPreferenceProfile(candidate.preferences)) &&
    typeof candidate.created_at === "string" &&
    typeof candidate.updated_at === "string";

  if (!baseValid) {
    return false;
  }

  if (candidate.journey_kind === "SINGLE_TRIP") {
    return isTripPlanningRequest(candidate.base_request);
  }

  if (candidate.journey_kind === "MULTI_CITY") {
    return isMultiCityTripRequest(candidate.multi_city_request);
  }

  return false;
}

function normalizeSnapshot(
  snapshot: SavedScenarioSnapshot,
  routeSummary: string | null,
  legCount: number | null,
  stayCount: number | null
): SavedScenarioSnapshot {
  return {
    ...snapshot,
    route_summary:
      snapshot.route_summary !== undefined ? snapshot.route_summary : routeSummary,
    leg_count: snapshot.leg_count !== undefined ? snapshot.leg_count : legCount,
    stay_count: snapshot.stay_count !== undefined ? snapshot.stay_count : stayCount,
  };
}

function migrateLegacyScenario(
  legacy: LegacySavedScenarioDefinition
): SavedScenarioDefinition {
  return {
    ...legacy,
    schema_version: DECISION_WORKSPACE_SCHEMA_VERSION,
    journey_kind: "SINGLE_TRIP",
    snapshot: normalizeSnapshot(
      legacy.snapshot,
      `${legacy.base_request.origin} -> ${legacy.base_request.destination}`,
      1,
      1
    ),
  };
}

export function isSavedScenarioDefinition(
  value: unknown
): value is SavedScenarioDefinition {
  return isSavedScenarioV2(value) || isLegacySavedScenario(value);
}

export function validateScenarioInput(input: SaveScenarioInput): SaveScenarioInput {
  validateScenarioName(input.name);

  if (input.journey_kind === "SINGLE_TRIP" && !isTripPlanningRequest(input.base_request)) {
    throw new ScenarioValidationError("Saved scenario request is invalid.");
  }

  if (
    input.journey_kind === "MULTI_CITY" &&
    !isMultiCityTripRequest(input.multi_city_request)
  ) {
    throw new ScenarioValidationError("Saved multi-city scenario request is invalid.");
  }

  if (!isScenarioAdjustments(input.scenario)) {
    throw new ScenarioValidationError("Saved scenario adjustments are invalid.");
  }

  if (!isScenarioSnapshot(input.snapshot)) {
    throw new ScenarioValidationError("Saved scenario snapshot is invalid.");
  }

  if (input.preferences !== undefined && !isTravelPreferenceProfile(input.preferences)) {
    throw new ScenarioValidationError("Saved scenario preferences are invalid.");
  }

  if (input.selected_option_ids.length > 3) {
    throw new ScenarioValidationError("You can save up to 3 selected option ids.");
  }

  return {
    ...input,
    name: normalizeScenarioName(input.name),
    selected_option_ids: [...new Set(input.selected_option_ids)],
  };
}

export function sanitizeSavedScenarios(
  rawItems: unknown
): SavedScenarioDefinition[] {
  if (!Array.isArray(rawItems)) {
    return [];
  }

  const normalized: SavedScenarioDefinition[] = [];
  for (const item of rawItems) {
    if (!isSavedScenarioDefinition(item)) {
      continue;
    }

    const migrated = isLegacySavedScenario(item)
      ? migrateLegacyScenario(item)
      : {
          ...item,
          schema_version: DECISION_WORKSPACE_SCHEMA_VERSION,
          snapshot:
            item.journey_kind === "SINGLE_TRIP"
              ? normalizeSnapshot(
                  item.snapshot,
                  `${item.base_request.origin} -> ${item.base_request.destination}`,
                  1,
                  1
                )
              : normalizeSnapshot(
                  item.snapshot,
                  item.multi_city_request.legs.length > 0
                    ? [
                        item.multi_city_request.legs[0].origin,
                        ...item.multi_city_request.legs.map((leg) => leg.destination),
                      ].join(" -> ")
                    : null,
                  item.multi_city_request.legs.length,
                  item.multi_city_request.stays.length
                ),
        };

    const name = normalizeScenarioName(migrated.name);
    if (!name) {
      continue;
    }

    normalized.push({
      ...migrated,
      name,
      selected_option_ids: [...new Set(migrated.selected_option_ids)].slice(0, 3),
      ...(migrated.preferences ? { preferences: migrated.preferences } : {}),
    });
  }

  return normalized;
}

