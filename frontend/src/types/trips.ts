import type { FlightOption } from "./flights";
import type { HotelOption } from "./hotels";

export type TripPlanningRequest = {
  origin: string;
  destination: string;
  departure_date: string;
  return_date: string;
  travelers: number;
  rooms: number;
  trip_type: "ROUND_TRIP" | "ONE_WAY";
  destination_context?: {
    id?: string | null;
    name?: string | null;
    canonical_display_name?: string | null;
    city_or_locality?: string | null;
    region?: string | null;
    country?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    destination_type?: string | null;
    source?: string | null;
    source_id?: string | null;
  } | null;
  trip_intent?: {
    pace?: "RELAXED" | "BALANCED" | "PACKED" | null;
    interests: string[];
    must_include: string[];
    avoid: string[];
  } | null;
};

export type WeatherContextRequest = {
  destination_city: string;
  departure_date: string;
  return_date: string;
};

export type WeatherContextResponse = {
  slice: "BUILD-39_WEATHER_CONTEXT";
  destination_city: string;
  departure_date: string;
  return_date: string;
  location: null | {
    city: string;
    latitude: number;
    longitude: number;
    timezone: string | null;
  };
  days: Array<{
    date: string;
    temperature_max_c: number | null;
    temperature_min_c: number | null;
    precipitation_probability_max_pct: number | null;
  }>;
  provenance: {
    source: string;
    source_type: "external" | "demo" | "system";
    data_status: "LIVE" | "DEMO" | "UNAVAILABLE";
    freshness: "RETRIEVED" | "UNAVAILABLE" | "UNKNOWN";
    retrieved_at: string | null;
    attribution: string | null;
  };
  message: string;
  warnings: string[];
};

export type ScenarioPriority = "LOWEST_COST" | "BALANCED" | "COMFORT";
export type MultiCityPriority =
  | "LOWEST_COST"
  | "BALANCED"
  | "COMFORT"
  | "BEST_VALUE";

export type PreferenceImportance = "LOW" | "MEDIUM" | "HIGH";
export type PreferencePriority = "LOWEST_COST" | "BALANCED" | "COMFORT" | "BEST_VALUE";
export type SoftPreferenceId =
  | "LOWER_TOTAL_COST"
  | "FEWER_STOPS"
  | "SHORTER_FLIGHT"
  | "LOWER_HOTEL_COST"
  | "HIGHER_HOTEL_RATING"
  | "BETTER_LOCATION"
  | "BEST_VALUE"
  | "COMFORT"
  | "BALANCED_TRIP";
export type AvoidPreferenceId =
  | "AVOID_STOPS"
  | "AVOID_LONG_FLIGHTS"
  | "AVOID_EXPENSIVE_HOTELS"
  | "AVOID_LOW_RATED_HOTELS"
  | "AVOID_OVERNIGHT_FLIGHTS";

export type TripHardConstraints = {
  maximum_budget_inr: number | null;
  maximum_flight_stops: number | null;
  maximum_hotel_nightly_price: number | null;
  minimum_hotel_rating: number | null;
  maximum_flight_duration_minutes: number | null;
  maximum_rooms: number | null;
};

export type SoftPreferenceRule = {
  preference_id: SoftPreferenceId;
  importance: PreferenceImportance;
};

export type AvoidPreferenceRule = {
  preference_id: AvoidPreferenceId;
  importance: PreferenceImportance;
};

export type TravelPreferenceProfile = {
  priority: PreferencePriority | null;
  hard_constraints: TripHardConstraints;
  soft_preferences: SoftPreferenceRule[];
  avoid_preferences: AvoidPreferenceRule[];
};

export type TripScenarioAdjustments = {
  travelers: number | null;
  rooms: number | null;
  budget_limit: number | null;
  priority: ScenarioPriority;
};

export type TripPricingSummary = {
  flight_total: number;
  hotel_total: number;
  estimated_trip_total: number;
  currency: string;
  notes: string[];
};

export type TripFitSummary = {
  label: "VALUE" | "BALANCED" | "COMFORT";
  reasons: string[];
};

export type TripOption = {
  trip_option_id: string;
  flight: FlightOption;
  hotel: HotelOption;
  stay_summary: {
    city: string;
    nights: number;
    check_in_date: string;
    check_out_date: string;
  };
  pricing_summary: TripPricingSummary;
  fit_summary: TripFitSummary;
  explanation: string[];
  source: {
    flight_source: "DEMO" | "LIVE" | "SANDBOX";
    hotel_source: "DEMO" | "LIVE" | "SANDBOX";
    trip_source_mode: "DEMO" | "LIVE" | "SANDBOX" | "MIXED" | "UNKNOWN";
  };
};

export type TripPlanningResponse = {
  slice: "BUILD-06_TRIP_PLANNING";
  planning_status: "COMPLETE" | "PARTIAL_SUCCESS" | "EMPTY";
  request: {
    origin: string;
    destination: string;
    departure_date: string;
    return_date: string;
    travelers: number;
    rooms: number;
    trip_type: "ROUND_TRIP" | "ONE_WAY";
    origin_airport_code: string;
    destination_airport_code: string;
    destination_city: string;
    destination_context?: TripPlanningRequest["destination_context"];
    trip_intent?: TripPlanningRequest["trip_intent"];
  };
  summary: {
    route: string;
    departure_date: string;
    return_date: string;
    nights: number;
    travelers: number;
    rooms: number;
  };
  trip_options: TripOption[];
  metadata: {
    option_count: number;
    option_limit: number;
    ordering_strategy: string[];
    combination_strategy: string;
    generated_at: string;
  };
  source: {
    source_mode: "DEMO" | "LIVE" | "SANDBOX" | "MIXED" | "UNKNOWN";
    flight_source: null | {
      source_mode: "DEMO" | "LIVE" | "SANDBOX";
      provider_id: string;
      provider_name: string;
    };
    hotel_source: null | {
      source_mode: "DEMO" | "LIVE" | "SANDBOX";
      provider_id: string;
      provider_name: string;
    };
  };
  domain_outcomes: Array<{
    domain: "flight" | "hotel";
    status: "SUCCESS" | "EMPTY" | "VALIDATION_ERROR" | "PROVIDER_ERROR";
    result_count: number;
    message: string;
  }>;
  warnings: string[];
};

export type MultiCityTravelLeg = {
  sequence: number;
  origin: string;
  destination: string;
  departure_date: string;
};

export type MultiCityTripStay = {
  sequence: number;
  destination: string;
  check_in_date: string;
  check_out_date: string;
  travelers: number | null;
  rooms: number | null;
};

export type MultiCityTripRequest = {
  travelers: number;
  rooms: number;
  trip_type: "ONE_WAY" | "ROUND_TRIP";
  priority: MultiCityPriority;
  budget_limit: number | null;
  legs: MultiCityTravelLeg[];
  stays: MultiCityTripStay[];
};

export type MultiCityTripOption = {
  multi_city_option_id: string;
  route: string;
  legs: Array<{
    sequence: number;
    origin_airport_code: string;
    destination_airport_code: string;
    departure_date: string;
    flight: FlightOption;
  }>;
  stays: Array<{
    sequence: number;
    destination_city: string;
    check_in_date: string;
    check_out_date: string;
    travelers: number;
    rooms: number;
    hotel: HotelOption;
  }>;
  pricing_summary: TripPricingSummary;
  fit_summary: TripFitSummary;
  explanation: string[];
  source: {
    flight_source: "DEMO" | "LIVE" | "SANDBOX";
    hotel_source: "DEMO" | "LIVE" | "SANDBOX";
    trip_source_mode: "DEMO" | "LIVE" | "SANDBOX" | "MIXED" | "UNKNOWN";
  };
};

export type MultiCityPlanningResponse = {
  slice: "BUILD-11_MULTI_CITY_PLANNING";
  planning_status: "COMPLETE" | "PARTIAL_SUCCESS" | "EMPTY";
  request: {
    travelers: number;
    rooms: number;
    trip_type: "ONE_WAY" | "ROUND_TRIP";
    priority: MultiCityPriority;
    budget_limit: number | null;
    legs: Array<{
      sequence: number;
      origin: string;
      destination: string;
      departure_date: string;
      origin_airport_code: string;
      destination_airport_code: string;
      destination_city: string;
    }>;
    stays: Array<{
      sequence: number;
      destination: string;
      destination_city: string;
      check_in_date: string;
      check_out_date: string;
      travelers: number;
      rooms: number;
    }>;
  };
  trip_options: MultiCityTripOption[];
  metadata: {
    option_count: number;
    option_limit: number;
    max_flights_per_leg: number;
    max_hotels_per_stay: number;
    ordering_strategy: string[];
    combination_strategy: string;
    generated_at: string;
  };
  source: {
    source_mode: "DEMO" | "LIVE" | "SANDBOX" | "MIXED" | "UNKNOWN";
    flight_source_modes: Array<"DEMO" | "LIVE" | "SANDBOX">;
    hotel_source_modes: Array<"DEMO" | "LIVE" | "SANDBOX">;
  };
  domain_outcomes: Array<{
    scope: "LEG" | "STAY";
    sequence: number;
    domain: "flight" | "hotel";
    status: "SUCCESS" | "EMPTY" | "VALIDATION_ERROR" | "PROVIDER_ERROR";
    result_count: number;
    message: string;
  }>;
  can_generate_complete_journeys: boolean;
  warnings: string[];
};

export type TripScenarioRequest = {
  base_request: TripPlanningRequest;
  selected_option_ids: string[];
  scenario: TripScenarioAdjustments;
};

export type TripScenarioOptionDelta = {
  trip_option_id: string;
  original_rank: number;
  adjusted_rank: number | null;
  original_total: number;
  adjusted_total: number | null;
  absolute_total_change: number | null;
  percent_total_change: number | null;
  original_fit: "VALUE" | "BALANCED" | "COMFORT";
  adjusted_fit: "VALUE" | "BALANCED" | "COMFORT" | null;
  changed: boolean;
  change_reasons: string[];
};

export type TripScenarioResponse = {
  slice: "BUILD-07_TRIP_SCENARIO";
  scenario: TripScenarioAdjustments;
  selected_option_ids: string[];
  original: TripPlanningResponse;
  adjusted: TripPlanningResponse;
  option_deltas: TripScenarioOptionDelta[];
  decision_signals: {
    lowest_total_option_id: string | null;
    shortest_flight_option_id: string | null;
    fewest_stops_option_id: string | null;
    lowest_hotel_cost_option_id: string | null;
    comfort_option_id: string | null;
  };
  warnings: string[];
};

export type HardConstraintResult = {
  constraint_id: string;
  label: string;
  satisfied: boolean;
  actual_value: string;
  requested_value: string;
  explanation: string;
};

export type PreferenceMatchResult = {
  preference_id: string;
  label: string;
  status: "MATCHED" | "PARTIAL" | "NOT_MATCHED" | "UNAVAILABLE";
  contribution: number;
  explanation: string;
};

export type AvoidPenaltyResult = {
  preference_id: string;
  label: string;
  penalty: number;
  explanation: string;
};

export type ConstraintAwareDecisionFit = {
  score: number;
  label: "VALUE" | "BALANCED" | "COMFORT";
  eligible: boolean;
  match_summary: string;
  matched_preferences: string[];
  missed_preferences: string[];
  unavailable_preferences: string[];
  tradeoffs: string[];
  ranking_reasons: string[];
  hard_constraints: HardConstraintResult[];
  preference_matches: PreferenceMatchResult[];
  avoid_penalties: AvoidPenaltyResult[];
  tie_break_reason: string | null;
};

export type ConstraintAwareSummary = {
  total_candidates: number;
  eligible_candidates: number;
  filtered_out_candidates: number;
  planning_status: "COMPLETE" | "PARTIAL_SUCCESS" | "EMPTY";
  message: string;
  elimination_reasons: string[];
  relaxation_hints: string[];
};

export type ConstraintAwareTripPlanningRequest = {
  trip_request: TripPlanningRequest;
  preferences: TravelPreferenceProfile;
};

export type ConstraintAwareTripPlanningResponse = {
  slice: "BUILD-14_CONSTRAINT_AWARE_TRIP_PLANNING";
  request: TripPlanningRequest;
  preferences: TravelPreferenceProfile;
  planning: TripPlanningResponse;
  ranked_option_ids: string[];
  evaluated_options: Array<{
    trip_option_id: string;
    ranking_position: number;
    decision_fit: ConstraintAwareDecisionFit;
  }>;
  summary: ConstraintAwareSummary;
  warnings: string[];
};

export type ConstraintAwareMultiCityPlanningRequest = {
  trip_request: MultiCityTripRequest;
  preferences: TravelPreferenceProfile;
};

export type ConstraintAwareMultiCityPlanningResponse = {
  slice: "BUILD-14_CONSTRAINT_AWARE_MULTI_CITY_PLANNING";
  request: MultiCityTripRequest;
  preferences: TravelPreferenceProfile;
  planning: MultiCityPlanningResponse;
  ranked_option_ids: string[];
  evaluated_options: Array<{
    multi_city_option_id: string;
    ranking_position: number;
    decision_fit: ConstraintAwareDecisionFit;
  }>;
  summary: ConstraintAwareSummary;
  warnings: string[];
};

export type ConstraintRecoveryRequest = {
  journey_kind: "SINGLE_TRIP" | "MULTI_CITY";
  base_request: TripPlanningRequest | null;
  multi_city_request: MultiCityTripRequest | null;
  preference_profile: TravelPreferenceProfile;
  candidate_limit?: number;
  recovery_limit?: number;
};

export type ConstraintRecoverySuggestion = {
  suggestion_id: string;
  changed_constraint: string;
  original_value: string;
  proposed_value: string;
  relaxation_type: "INCREASE_MAX" | "DECREASE_MIN";
  affected_scope: string;
  diagnostic?: {
    scope:
      | "JOURNEY_WIDE"
      | "LEG_WIDE"
      | "FLIGHT_LEG"
      | "STAY"
      | "MULTIPLE_LEGS"
      | "MULTIPLE_STAYS"
      | "UNKNOWN";
    constraint_type: string;
    metric: string | null;
    violation_direction: "ABOVE_MAX" | "BELOW_MIN" | "UNKNOWN";
    required_value: number | null;
    observed_value: number | null;
    leg_sequence: number | null;
    stay_sequence: number | null;
    destination: string | null;
    affected_leg_sequences: number[];
    affected_stay_sequences: number[];
  } | null;
  eligible_option_count: number;
  candidate_recovery_ratio: number;
  best_option_id: string | null;
  estimated_total: number | null;
  score: number | null;
  fit: "VALUE" | "BALANCED" | "COMFORT" | null;
  proposed_preferences: TravelPreferenceProfile;
  what_changed: string;
  why_it_helps: string;
  tradeoffs: string[];
  warning: string;
  deterministic_rank: number;
};

export type ConstraintRecoveryResponse = {
  slice: "BUILD-15_CONSTRAINT_RECOVERY";
  original_request: ConstraintRecoveryRequest;
  original_outcome: {
    journey_kind: "SINGLE_TRIP" | "MULTI_CITY";
    total_candidates: number;
    eligible_candidates: number;
    filtered_out_candidates: number;
    best_option_id: string | null;
    best_option_estimated_total: number | null;
    best_option_score: number | null;
    best_option_fit: "VALUE" | "BALANCED" | "COMFORT" | null;
  };
  recovery_status:
    | "SUCCESS"
    | "NO_RECOVERY_NEEDED"
    | "NO_RECOVERY_FOUND"
    | "RECOVERY_AVAILABLE"
    | "PARTIAL_SUCCESS"
    | "VALIDATION_ERROR";
  suggestions: ConstraintRecoverySuggestion[];
  metadata: {
    evaluated_suggestion_count: number;
    returned_suggestion_count: number;
    recovery_limit: number;
    ordering_strategy: string[];
  };
  source: "DEMO" | "LIVE" | "SANDBOX" | "MIXED" | "UNKNOWN";
  warnings: string[];
};
