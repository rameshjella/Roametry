import type {
  ScenarioPriority,
  TripPlanningRequest,
  TripScenarioAdjustments,
} from "../../types/trips";

export const DECISION_WORKSPACE_SCHEMA_VERSION = 1;

export type SavedScenarioSnapshot = {
  best_trip_option_id: string | null;
  estimated_trip_total: number | null;
  flight_total: number | null;
  hotel_total: number | null;
  fit_label: "VALUE" | "BALANCED" | "COMFORT" | null;
  currency: string;
};

export type SavedScenarioDefinition = {
  id: string;
  schema_version: number;
  name: string;
  base_request: TripPlanningRequest;
  scenario: TripScenarioAdjustments;
  selected_option_ids: string[];
  snapshot: SavedScenarioSnapshot;
  created_at: string;
  updated_at: string;
};

export type SaveScenarioInput = {
  name: string;
  base_request: TripPlanningRequest;
  scenario: TripScenarioAdjustments;
  selected_option_ids: string[];
  snapshot: SavedScenarioSnapshot;
};

export type UpdateScenarioInput = {
  name?: string;
  base_request?: TripPlanningRequest;
  scenario?: TripScenarioAdjustments;
  selected_option_ids?: string[];
  snapshot?: SavedScenarioSnapshot;
};

export type SavedScenarioComparisonSignal = {
  scenario_id: string;
  summary: string;
};

export function defaultScenarioAdjustments(
  priority: ScenarioPriority = "BALANCED"
): TripScenarioAdjustments {
  return {
    travelers: null,
    rooms: null,
    budget_limit: null,
    priority,
  };
}

