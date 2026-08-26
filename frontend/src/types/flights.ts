export type TripType = "ONE_WAY" | "ROUND_TRIP";

export type FlightSearchRequest = {
  origin: string;
  destination: string;
  departure_date: string;
  return_date: string | null;
  travelers: number;
  trip_type: TripType;
};

export type Airport = {
  code: string;
  city: string;
  name: string;
};

export type Airline = {
  code: string;
  name: string;
};

export type Price = {
  amount: number;
  currency: string;
};

export type FlightSegment = {
  segment_id: string;
  origin: Airport;
  destination: Airport;
  departure_time: string;
  arrival_time: string;
  duration_minutes: number;
  stops: number;
};

export type FlightOption = {
  option_id: string;
  airline: Airline;
  flight_number: string;
  origin: Airport;
  destination: Airport;
  departure_time: string;
  arrival_time: string;
  duration_minutes: number;
  duration_text: string;
  stops: number;
  cabin_class: "Economy";
  baggage: string;
  price: Price;
  segments: FlightSegment[];
  fit_hints: {
    price_rank_hint: "low" | "mid" | "high";
    duration_minutes: number;
    stops: number;
    schedule_quality_hint: "early" | "midday" | "late";
  };
};

export type FlightSearchResponse = {
  slice: "BUILD-04_FLIGHT_DISCOVERY";
  request: {
    origin: string;
    destination: string;
    departure_date: string;
    return_date: string | null;
    travelers: number;
    trip_type: TripType;
  };
  results: FlightOption[];
  metadata: {
    result_count: number;
    sort_strategy: string[];
    generated_at: string;
  };
  source: {
    source_mode: "DEMO" | "LIVE" | "SANDBOX";
    provider_id: string;
    provider_name: string;
    retrieved_at: string | null;
  };
  warnings: string[];
};

