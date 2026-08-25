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
    flight_source: "DEMO" | "LIVE";
    hotel_source: "DEMO" | "LIVE";
    trip_source_mode: "DEMO" | "LIVE" | "MIXED" | "UNKNOWN";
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
    source_mode: "DEMO" | "LIVE" | "MIXED" | "UNKNOWN";
    flight_source: null | {
      source_mode: "DEMO" | "LIVE";
      provider_id: string;
      provider_name: string;
    };
    hotel_source: null | {
      source_mode: "DEMO" | "LIVE";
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

