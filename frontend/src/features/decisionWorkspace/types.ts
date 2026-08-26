import type {
  MultiCityTripRequest,
  TripPlanningRequest,
  TravelPreferenceProfile,
} from "../../types/trips";

export const DECISION_WORKSPACE_SCHEMA_VERSION = 2;

export type JourneyKind = "SINGLE_TRIP" | "MULTI_CITY";

export type DecisionScenarioPriority =
  | "LOWEST_COST"
  | "BALANCED"
  | "COMFORT"
  | "BEST_VALUE";

export type DecisionScenarioAdjustments = {
  travelers: number | null;
  rooms: number | null;
  budget_limit: number | null;
  priority: DecisionScenarioPriority;
};

export type SavedScenarioSingleTripRequest = {
  journey_kind: "SINGLE_TRIP";
  base_request: TripPlanningRequest;
};

export type SavedScenarioMultiCityRequest = {
  journey_kind: "MULTI_CITY";
  multi_city_request: MultiCityTripRequest;
};

export type SavedScenarioRequestEnvelope =
  | SavedScenarioSingleTripRequest
  | SavedScenarioMultiCityRequest;

export type SavedScenarioSnapshot = {
  best_trip_option_id: string | null;
  estimated_trip_total: number | null;
  flight_total: number | null;
  hotel_total: number | null;
  duration_minutes?: number | null;
  stops?: number | null;
  fit_label: "VALUE" | "BALANCED" | "COMFORT" | null;
  currency: string;
  route_summary: string | null;
  leg_count: number | null;
  stay_count: number | null;
};

export type SavedScenarioBase = {
  id: string;
  schema_version: number;
  name: string;
  scenario: DecisionScenarioAdjustments;
  selected_option_ids: string[];
  snapshot: SavedScenarioSnapshot;
  preferences?: TravelPreferenceProfile;
  created_at: string;
  updated_at: string;
};

export type SavedScenarioDefinition = SavedScenarioBase & SavedScenarioRequestEnvelope;

export type SaveScenarioInputBase = {
  name: string;
  scenario: DecisionScenarioAdjustments;
  selected_option_ids: string[];
  snapshot: SavedScenarioSnapshot;
  preferences?: TravelPreferenceProfile;
};

export type SaveScenarioInput = SaveScenarioInputBase & SavedScenarioRequestEnvelope;

export type UpdateScenarioInput = {
  name?: string;
  base_request?: TripPlanningRequest;
  multi_city_request?: MultiCityTripRequest;
  scenario?: DecisionScenarioAdjustments;
  selected_option_ids?: string[];
  snapshot?: SavedScenarioSnapshot;
  preferences?: TravelPreferenceProfile;
};

export type SavedScenarioComparisonSignal = {
  scenario_id: string;
  summary: string;
};

export function defaultScenarioAdjustments(
  priority: DecisionScenarioPriority = "BALANCED"
): DecisionScenarioAdjustments {
  return {
    travelers: null,
    rooms: null,
    budget_limit: null,
    priority,
  };
}

export function isSingleTripScenario(
  scenario: SavedScenarioDefinition
): scenario is SavedScenarioBase & SavedScenarioSingleTripRequest {
  return scenario.journey_kind === "SINGLE_TRIP";
}

export function isMultiCityScenario(
  scenario: SavedScenarioDefinition
): scenario is SavedScenarioBase & SavedScenarioMultiCityRequest {
  return scenario.journey_kind === "MULTI_CITY";
}

export function scenarioRouteSummary(scenario: SavedScenarioDefinition): string {
  if (scenario.snapshot.route_summary) {
    return scenario.snapshot.route_summary;
  }
  if (scenario.journey_kind === "SINGLE_TRIP") {
    return `${scenario.base_request.origin} -> ${scenario.base_request.destination}`;
  }
  const legs = scenario.multi_city_request.legs;
  if (legs.length === 0) {
    return "Route not available";
  }
  const parts = [legs[0].origin, ...legs.map((item) => item.destination)];
  return parts.join(" -> ");
}

export function scenarioTravelers(scenario: SavedScenarioDefinition): number {
  if (scenario.scenario.travelers !== null) {
    return scenario.scenario.travelers;
  }
  if (scenario.journey_kind === "SINGLE_TRIP") {
    return scenario.base_request.travelers;
  }
  return scenario.multi_city_request.travelers;
}

export function scenarioRooms(scenario: SavedScenarioDefinition): number {
  if (scenario.scenario.rooms !== null) {
    return scenario.scenario.rooms;
  }
  if (scenario.journey_kind === "SINGLE_TRIP") {
    return scenario.base_request.rooms;
  }
  return scenario.multi_city_request.rooms;
}

export function scenarioTripType(scenario: SavedScenarioDefinition): "ROUND_TRIP" | "ONE_WAY" {
  if (scenario.journey_kind === "SINGLE_TRIP") {
    return scenario.base_request.trip_type;
  }
  return scenario.multi_city_request.trip_type;
}

export function scenarioDestinationLabel(scenario: SavedScenarioDefinition): string {
  if (scenario.journey_kind === "SINGLE_TRIP") {
    return scenario.base_request.destination;
  }
  const lastLeg = scenario.multi_city_request.legs[scenario.multi_city_request.legs.length - 1];
  return lastLeg?.destination ?? "MULTI_CITY";
}

export function scenarioDateRangeLabel(scenario: SavedScenarioDefinition): string | null {
  if (scenario.journey_kind === "SINGLE_TRIP") {
    return `${scenario.base_request.departure_date} to ${scenario.base_request.return_date}`;
  }

  const firstLeg = scenario.multi_city_request.legs[0];
  const lastStay = scenario.multi_city_request.stays[scenario.multi_city_request.stays.length - 1];
  if (!firstLeg) {
    return null;
  }
  const endDate = lastStay?.check_out_date ?? scenario.multi_city_request.legs[scenario.multi_city_request.legs.length - 1]?.departure_date;
  if (!endDate) {
    return null;
  }

  return `${firstLeg.departure_date} to ${endDate}`;
}

