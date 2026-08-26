import { describe, expect, it } from "vitest";

import { buildMultiCityItinerary, buildSingleTripItinerary } from "./itineraryBuilder";
import type { DecisionBrief } from "../decisionBrief/decisionBrief";
import type { DestinationActivityResponse } from "../../types/destinations";
import type { MultiCityPlanningResponse, TripPlanningResponse } from "../../types/trips";

const brief: DecisionBrief = {
  journey_kind: "SINGLE_TRIP",
  selected_option_id: "TRIP-1",
  eligible: true,
  primary_signal: "BEST_BALANCED_FIT",
  primary_label: "Best balanced fit",
  score: 84,
  score_label: "84/100",
  matched_preferences: [],
  unmet_preferences: [],
  penalized_preferences: [],
  hard_constraint_summary: {
    satisfied: 1,
    violated: 0,
    violations: [],
  },
  reasons: [{ kind: "MUST", statement: "Meets active must-have constraints." }],
  tradeoffs: [],
  baseline: {
    status: "NO_BASELINE",
    source_label: null,
    summary: "No baseline",
    details: [],
  },
  alternatives: [],
  warnings: [],
  personalization: {
    headline: "Based on what you told us, this is the best balance.",
    details: ["Matched preferences: Fewer stops."],
  },
};

const singleTripResponse: TripPlanningResponse = {
  slice: "BUILD-06_TRIP_PLANNING",
  planning_status: "COMPLETE",
  request: {
    origin: "HYD",
    destination: "GOI",
    departure_date: "2026-12-10",
    return_date: "2026-12-13",
    travelers: 2,
    rooms: 1,
    trip_type: "ROUND_TRIP",
    origin_airport_code: "HYD",
    destination_airport_code: "GOI",
    destination_city: "Goa",
  },
  summary: {
    route: "HYD -> Goa",
    departure_date: "2026-12-10",
    return_date: "2026-12-13",
    nights: 3,
    travelers: 2,
    rooms: 1,
  },
  trip_options: [
    {
      trip_option_id: "TRIP-1",
      flight: {
        option_id: "F-1",
        airline: { code: "6E", name: "IndiGo" },
        flight_number: "6E 123",
        origin: { code: "HYD", city: "Hyderabad", name: "RGIA" },
        destination: { code: "GOI", city: "Goa", name: "Goa" },
        departure_time: "2026-12-10T08:00:00",
        arrival_time: "2026-12-10T10:10:00",
        duration_minutes: 130,
        duration_text: "2h 10m",
        stops: 0,
        cabin_class: "Economy",
        baggage: "Cabin",
        price: { amount: 8200, currency: "INR" },
        segments: [],
        fit_hints: {
          price_rank_hint: "low",
          duration_minutes: 130,
          stops: 0,
          schedule_quality_hint: "early",
        },
      },
      hotel: {
        option_id: "H-1",
        property_name: "Azure Coast Retreat",
        category: "4-star",
        demo_rating: 4.4,
        room_type: "Sea View",
        location: { city: "Goa", area: "Candolim", distance_from_center_km: 1.5 },
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
        guests: 2,
        rooms: 1,
        max_guests_per_room: 2,
        amenities: [],
        price: { nightly_price: 6500, total_stay_price: 19500, nights: 3, currency: "INR" },
        fit_hints: {
          value_hint: "Good",
          location_convenience_hint: "Central",
          amenity_match_hint: "Solid",
          stay_value_hint: "Good",
        },
      },
      stay_summary: {
        city: "Goa",
        nights: 3,
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
      },
      pricing_summary: {
        flight_total: 8200,
        hotel_total: 19500,
        estimated_trip_total: 27700,
        currency: "INR",
        notes: [],
      },
      fit_summary: {
        label: "BALANCED",
        reasons: ["Balanced fit"],
      },
      explanation: ["Balanced fit"],
      source: {
        flight_source: "DEMO",
        hotel_source: "DEMO",
        trip_source_mode: "DEMO",
      },
    },
  ],
  metadata: {
    option_count: 1,
    option_limit: 5,
    ordering_strategy: ["estimated_trip_total_asc"],
    combination_strategy: "bounded",
    generated_at: "2026-08-25T10:00:00",
  },
  source: {
    source_mode: "DEMO",
    flight_source: null,
    hotel_source: null,
  },
  domain_outcomes: [
    { domain: "flight", status: "SUCCESS", result_count: 1, message: "ok" },
    { domain: "hotel", status: "SUCCESS", result_count: 1, message: "ok" },
  ],
  warnings: [],
};

const multiCityResponse: MultiCityPlanningResponse = {
  slice: "BUILD-11_MULTI_CITY_PLANNING",
  planning_status: "COMPLETE",
  request: {
    travelers: 2,
    rooms: 1,
    trip_type: "ONE_WAY",
    priority: "BALANCED",
    budget_limit: null,
    legs: [
      {
        sequence: 1,
        origin: "HYD",
        destination: "DEL",
        departure_date: "2026-12-10",
        origin_airport_code: "HYD",
        destination_airport_code: "DEL",
        destination_city: "Delhi",
      },
      {
        sequence: 2,
        origin: "DEL",
        destination: "GOI",
        departure_date: "2026-12-12",
        origin_airport_code: "DEL",
        destination_airport_code: "GOI",
        destination_city: "Goa",
      },
    ],
    stays: [
      {
        sequence: 1,
        destination: "DEL",
        destination_city: "Delhi",
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-12",
        travelers: 2,
        rooms: 1,
      },
      {
        sequence: 2,
        destination: "GOI",
        destination_city: "Goa",
        check_in_date: "2026-12-12",
        check_out_date: "2026-12-14",
        travelers: 2,
        rooms: 1,
      },
    ],
  },
  trip_options: [
    {
      multi_city_option_id: "MC-1",
      route: "HYD -> DEL -> GOI",
      legs: [
        {
          sequence: 1,
          origin_airport_code: "HYD",
          destination_airport_code: "DEL",
          departure_date: "2026-12-10",
          flight: singleTripResponse.trip_options[0].flight,
        },
        {
          sequence: 2,
          origin_airport_code: "DEL",
          destination_airport_code: "GOI",
          departure_date: "2026-12-12",
          flight: {
            ...singleTripResponse.trip_options[0].flight,
            option_id: "F-2",
            origin: {
              ...singleTripResponse.trip_options[0].flight.origin,
              code: "DEL",
              city: "Delhi",
            },
            destination: {
              ...singleTripResponse.trip_options[0].flight.destination,
              code: "GOI",
              city: "Goa",
            },
          },
        },
      ],
      stays: [
        {
          sequence: 1,
          destination_city: "Delhi",
          check_in_date: "2026-12-10",
          check_out_date: "2026-12-12",
          travelers: 2,
          rooms: 1,
          hotel: {
            ...singleTripResponse.trip_options[0].hotel,
            location: {
              ...singleTripResponse.trip_options[0].hotel.location,
              city: "Delhi",
            },
          },
        },
        {
          sequence: 2,
          destination_city: "Goa",
          check_in_date: "2026-12-12",
          check_out_date: "2026-12-14",
          travelers: 2,
          rooms: 1,
          hotel: singleTripResponse.trip_options[0].hotel,
        },
      ],
      pricing_summary: singleTripResponse.trip_options[0].pricing_summary,
      fit_summary: singleTripResponse.trip_options[0].fit_summary,
      explanation: ["Balanced fit"],
      source: {
        flight_source: "DEMO",
        hotel_source: "DEMO",
        trip_source_mode: "DEMO",
      },
    },
  ],
  metadata: {
    option_count: 1,
    option_limit: 5,
    max_flights_per_leg: 3,
    max_hotels_per_stay: 3,
    ordering_strategy: ["estimated_trip_total_asc"],
    combination_strategy: "bounded",
    generated_at: "2026-08-25T10:00:00",
  },
  source: {
    source_mode: "DEMO",
    flight_source_modes: ["DEMO"],
    hotel_source_modes: ["DEMO"],
  },
  domain_outcomes: [],
  can_generate_complete_journeys: true,
  warnings: [],
};

describe("itineraryBuilder", () => {
  it("builds a single-trip itinerary from canonical selected option data", () => {
    const itinerary = buildSingleTripItinerary({
      scenarioId: "scenario-1",
      scenarioName: "Goa - Balanced",
      response: singleTripResponse,
      selectedOption: singleTripResponse.trip_options[0],
      brief,
    });

    expect(itinerary.trip_name).toBe("Goa - Balanced");
    expect(itinerary.selected_plan_id).toBe("TRIP-1");
    expect(itinerary.days.length).toBe(4);
    expect(itinerary.days[0].location).toBe("Goa");
    expect(itinerary.days[0].events[0].kind).toBe("CONFIRMED");
    expect(itinerary.days[0].events.map((item) => item.detail).join(" ")).toMatch(/hyd to goi/i);
    expect(itinerary.days[1].events.some((item) => item.kind === "UNAVAILABLE")).toBe(true);
    expect(itinerary.plan_explanation?.assumptions.join(" ")).toMatch(/straight-line distance/i);
    expect(itinerary.trip_brief?.title).toBe("Goa - Balanced");
    expect(itinerary.trip_brief?.route).toBe("HYD -> GOI");
    expect(itinerary.trip_brief?.decision_summary).toMatch(/best balanced fit/i);
    expect(itinerary.trip_brief?.provenance_notes.join(" ")).toMatch(/planning data only/i);
  });

  it("builds a multi-city itinerary with deterministic day ordering and visible city transitions", () => {
    const itinerary = buildMultiCityItinerary({
      scenarioId: "scenario-2",
      scenarioName: "HYD to GOI - Multi-City",
      response: multiCityResponse,
      selectedOption: multiCityResponse.trip_options[0],
      brief: {
        ...brief,
        journey_kind: "MULTI_CITY",
      },
    });

    expect(itinerary.journey_kind).toBe("MULTI_CITY");
    expect(itinerary.days[0].date).toBe("2026-12-10");
    expect(itinerary.days[0].events[0].title).toMatch(/city transition/i);
    expect(itinerary.days[0].events[0].detail).toMatch(/leg 1/i);
    expect(itinerary.days[0].location).toMatch(/delhi|hyd to del/i);
    const transitionDay = itinerary.days.find((item) => item.date === "2026-12-12");
    expect(transitionDay).toBeTruthy();
    expect(transitionDay?.events.some((item) => item.title.toLowerCase().includes("check-out"))).toBe(true);
    expect(transitionDay?.events.some((item) => item.title.toLowerCase().includes("check-in"))).toBe(true);
    expect(itinerary.trip_brief?.route).toBe("HYD -> DEL -> GOI");
    expect(itinerary.trip_brief?.tradeoffs).toEqual([]);
    expect(itinerary.trip_brief?.provenance_notes.join(" ")).toMatch(/source mode: demo/i);
  });

  it("computes deterministic geographic backtracking and fit signals from real coordinates", () => {
    const activityContext: DestinationActivityResponse = {
      slice: "BUILD-41_DESTINATION_ACTIVITY_CONTEXT",
      status: "SUCCESS",
      destination_query: "Goa",
      activity_results: [
        {
          id: "a-1",
          name: "Alpha Museum",
          canonical_display_name: "Alpha Museum, Goa",
          category: "culture",
          city_or_locality: "Goa",
          region: "Goa",
          country: "India",
          latitude: 15.5001,
          longitude: 73.8001,
          distance_from_center_km: 1,
          source: "OpenStreetMap Nominatim",
          source_id: "1001",
          source_url: "https://nominatim.openstreetmap.org/ui/details.html?place_id=1001",
        },
        {
          id: "b-1",
          name: "Bridge Market",
          canonical_display_name: "Bridge Market, Goa",
          category: "culture",
          city_or_locality: "Goa",
          region: "Goa",
          country: "India",
          latitude: 15.535,
          longitude: 73.9,
          distance_from_center_km: 1,
          source: "OpenStreetMap Nominatim",
          source_id: "1002",
          source_url: "https://nominatim.openstreetmap.org/ui/details.html?place_id=1002",
        },
        {
          id: "a-2",
          name: "Zoo Point",
          canonical_display_name: "Zoo Point, Goa",
          category: "culture",
          city_or_locality: "Goa",
          region: "Goa",
          country: "India",
          latitude: 15.5006,
          longitude: 73.8006,
          distance_from_center_km: 1,
          source: "OpenStreetMap Nominatim",
          source_id: "1003",
          source_url: "https://nominatim.openstreetmap.org/ui/details.html?place_id=1003",
        },
      ],
      metadata: {
        result_count: 3,
        result_limit: 18,
        ordering_strategy: ["distance_from_center_asc_when_available"],
        generated_at: "2026-08-27T10:00:00Z",
      },
      provenance: {
        provider_id: "nominatim",
        provider_name: "OpenStreetMap Nominatim",
        source_mode: "LIVE",
        freshness: "RETRIEVED",
        retrieved_at: "2026-08-27T10:00:00Z",
        attribution: "https://www.openstreetmap.org/copyright",
      },
      message: "ok",
      warnings: [],
    };

    const itinerary = buildSingleTripItinerary({
      scenarioId: "scenario-geo",
      scenarioName: "Goa - Geo",
      response: singleTripResponse,
      selectedOption: singleTripResponse.trip_options[0],
      brief,
      activityContext,
      preferences: {
        priority: "LOWEST_COST",
        hard_constraints: {
          maximum_budget_inr: null,
          maximum_flight_stops: null,
          maximum_hotel_nightly_price: null,
          minimum_hotel_rating: null,
          maximum_flight_duration_minutes: null,
          maximum_rooms: null,
        },
        soft_preferences: [],
        avoid_preferences: [],
      },
    });

    expect((itinerary.map_points?.length ?? 0)).toBeGreaterThanOrEqual(3);
    expect(itinerary.day_geography?.some((item) => item.possible_backtracking)).toBe(true);
    expect((itinerary.geographic_overview?.days_with_backtracking.length ?? 0)).toBeGreaterThan(0);
    expect(itinerary.geographic_overview?.fit).toMatch(/MEDIUM|LOW/);
  });
});

