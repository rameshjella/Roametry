import type { TripPlanningRequest, TripScenarioAdjustments } from "../../types/trips";
import {
  DECISION_WORKSPACE_SCHEMA_VERSION,
  type SaveScenarioInput,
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

export function isScenarioAdjustments(value: unknown): value is TripScenarioAdjustments {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const travelersValid = candidate.travelers === null || typeof candidate.travelers === "number";
  const roomsValid = candidate.rooms === null || typeof candidate.rooms === "number";
  const budgetValid = candidate.budget_limit === null || typeof candidate.budget_limit === "number";
  const priorityValid =
    candidate.priority === "LOWEST_COST" ||
    candidate.priority === "BALANCED" ||
    candidate.priority === "COMFORT";

  return travelersValid && roomsValid && budgetValid && priorityValid;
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
    (candidate.fit_label === null ||
      candidate.fit_label === "VALUE" ||
      candidate.fit_label === "BALANCED" ||
      candidate.fit_label === "COMFORT") &&
    typeof candidate.currency === "string"
  );
}

export function isSavedScenarioDefinition(
  value: unknown
): value is SavedScenarioDefinition {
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

export function validateScenarioInput(input: SaveScenarioInput): SaveScenarioInput {
  validateScenarioName(input.name);

  if (!isTripPlanningRequest(input.base_request)) {
    throw new ScenarioValidationError("Saved scenario request is invalid.");
  }

  if (!isScenarioAdjustments(input.scenario)) {
    throw new ScenarioValidationError("Saved scenario adjustments are invalid.");
  }

  if (!isScenarioSnapshot(input.snapshot)) {
    throw new ScenarioValidationError("Saved scenario snapshot is invalid.");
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

  return rawItems
    .filter((item) => isSavedScenarioDefinition(item))
    .filter((item) => item.schema_version === DECISION_WORKSPACE_SCHEMA_VERSION)
    .map((item) => ({
      ...item,
      name: normalizeScenarioName(item.name),
      selected_option_ids: [...new Set(item.selected_option_ids)].slice(0, 3),
    }))
    .filter((item) => item.name.length > 0);
}

