import type { DecisionBrief } from "../decisionBrief/decisionBrief";
import type { DestinationActivityResponse, DestinationRecord } from "../../types/destinations";
import type {
  MultiCityPlanningResponse,
  MultiCityTripOption,
  TripOption,
  TripPlanningResponse,
  TravelPreferenceProfile,
} from "../../types/trips";

export const ITINERARY_SCHEMA_VERSION = 4;

export type ItineraryStatus = "PLANNING" | "CHOSEN" | "BUILDING" | "READY";

export type ItineraryEventKind =
  | "CONFIRMED"
  | "USER_PROVIDED"
  | "PLACEHOLDER"
  | "UNAVAILABLE";

export type ItineraryDayEvent = {
  id: string;
  kind: ItineraryEventKind;
  title: string;
  detail: string;
  place?: {
    name: string;
    category: string;
    latitude: number | null;
    longitude: number | null;
    distance_from_center_km: number | null;
    source: string;
    source_url: string | null;
  };
};

export type ItineraryDaySummary = {
  purpose: string;
  intensity: "LIGHT" | "BALANCED" | "FULL";
  areas_covered: string[];
  tradeoffs: string[];
};

export type ItineraryDay = {
  day_number: number;
  date: string;
  title: string;
  location: string;
  events: ItineraryDayEvent[];
  summary?: ItineraryDaySummary;
};

export type TripPlanExplanation = {
  why: string[];
  tradeoffs: string[];
  assumptions: string[];
};

export type ItineraryMapPoint = {
  id: string;
  event_id: string;
  sequence: number;
  day_number: number;
  label: string;
  latitude: number;
  longitude: number;
  category: string;
  source: string;
  source_url: string | null;
};

export type GeographicFit = "HIGH" | "MEDIUM" | "LOW" | "UNAVAILABLE";

export type ItineraryDayGeography = {
  day_number: number;
  stop_count: number;
  mapped_stop_count: number;
  missing_coordinate_count: number;
  cluster_count: number;
  sequence_distance_km: number | null;
  spread_km: number | null;
  possible_backtracking: boolean;
  summary: string;
};

export type ItineraryGeographicOverview = {
  status: "AVAILABLE" | "PARTIAL" | "NO_COORDINATES" | "UNAVAILABLE";
  fit: GeographicFit;
  total_stops: number;
  mapped_stops: number;
  missing_coordinate_stops: number;
  total_sequence_distance_km: number | null;
  max_day_spread_km: number | null;
  days_with_backtracking: number[];
  tradeoff_notes: string[];
};

export type TripBriefDayEvent = {
  kind: ItineraryEventKind;
  title: string;
  detail: string;
};

export type TripBriefDay = {
  day_number: number;
  date: string;
  title: string;
  location: string;
  events: TripBriefDayEvent[];
};

export type TripBriefArtifact = {
  title: string;
  journey_kind: "SINGLE_TRIP" | "MULTI_CITY";
  route: string;
  start_date: string;
  end_date: string;
  travelers: number;
  rooms: number;
  trip_type: "ROUND_TRIP" | "ONE_WAY";
  selected_transportation: string;
  accommodation: string;
  decision_summary: string;
  preference_summary: {
    headline: string;
    details: string[];
    matched: string[];
    unmet: string[];
    penalties: string[];
  };
  baseline: {
    source_label: string | null;
    summary: string;
    details: string[];
  };
  tradeoffs: string[];
  caveats: string[];
  provenance_notes: string[];
  days: TripBriefDay[];
};

export type SavedItineraryDefinition = {
  id: string;
  schema_version: number;
  scenario_id: string;
  journey_kind: "SINGLE_TRIP" | "MULTI_CITY";
  trip_name: string;
  origin: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  travelers: number;
  rooms: number;
  trip_type: "ROUND_TRIP" | "ONE_WAY";
  selected_plan_id: string;
  decision_signal: string;
  decision_summary: string;
  transportation_summary: string;
  accommodation_summary: string;
  destination_context?: DestinationRecord | null;
  plan_explanation?: TripPlanExplanation;
  map_points?: ItineraryMapPoint[];
  day_geography?: ItineraryDayGeography[];
  geographic_overview?: ItineraryGeographicOverview;
  activity_provenance?: {
    source_mode: "LIVE" | "DEMO" | "UNAVAILABLE";
    provider_name: string;
    freshness: "RETRIEVED" | "CACHED" | "UNAVAILABLE" | "UNKNOWN";
    status: "SUCCESS" | "PARTIAL_SUCCESS" | "EMPTY" | "UNAVAILABLE" | "INVALID_QUERY";
    message: string;
  };
  trip_brief?: TripBriefArtifact;
  status: ItineraryStatus;
  days: ItineraryDay[];
  created_at: string;
  updated_at: string;
};

export type BuildSingleTripItineraryInput = {
  scenarioId: string;
  scenarioName: string;
  response: TripPlanningResponse;
  selectedOption: TripOption;
  brief: DecisionBrief;
  destinationContext?: DestinationRecord | null;
  activityContext?: DestinationActivityResponse | null;
  preferences?: TravelPreferenceProfile;
};

export type BuildMultiCityItineraryInput = {
  scenarioId: string;
  scenarioName: string;
  response: MultiCityPlanningResponse;
  selectedOption: MultiCityTripOption;
  brief: DecisionBrief;
};

export function itineraryStatusLabel(status: ItineraryStatus): string {
  if (status === "PLANNING") {
    return "Planning";
  }
  if (status === "CHOSEN") {
    return "Chosen";
  }
  if (status === "BUILDING") {
    return "Building";
  }
  return "Ready";
}

export function itineraryEventKindLabel(kind: ItineraryEventKind): string {
  if (kind === "CONFIRMED") {
    return "Confirmed";
  }
  if (kind === "USER_PROVIDED") {
    return "User provided";
  }
  if (kind === "PLACEHOLDER") {
    return "Planning placeholder";
  }
  return "Unavailable information";
}

