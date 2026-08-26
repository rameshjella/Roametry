import { describe, expect, it } from "vitest";

import type {
  ConstraintAwareDecisionFit,
  MultiCityPlanningResponse,
  TripPlanningResponse,
} from "../../types/trips";
import {
  buildMultiCityDecisionBrief,
  buildSingleTripDecisionBrief,
} from "./decisionBrief";

function fit(overrides?: Partial<ConstraintAwareDecisionFit>): ConstraintAwareDecisionFit {
  return {
    score: 70,
    label: "BALANCED",
    eligible: true,
    match_summary: "Meets your required constraints.",
    matched_preferences: ["Fewer stops"],
    missed_preferences: [],
    unavailable_preferences: [],
    tradeoffs: [],
    ranking_reasons: ["Higher preference score."],
    hard_constraints: [],
    preference_matches: [],
    avoid_penalties: [],
    tie_break_reason: null,
    ...overrides,
  };
}

const singleResponse: TripPlanningResponse = {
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
      trip_option_id: "OPT-1",
      flight: {
        option_id: "F-1",
        airline: { code: "6E", name: "IndiGo" },
        flight_number: "6E 111",
        origin: { code: "HYD", city: "Hyderabad", name: "Airport" },
        destination: { code: "GOI", city: "Goa", name: "Airport" },
        departure_time: "2026-12-10T09:00:00",
        arrival_time: "2026-12-10T10:30:00",
        duration_minutes: 90,
        duration_text: "1h 30m",
        stops: 0,
        cabin_class: "Economy",
        baggage: "Cabin",
        price: { amount: 5000, currency: "INR" },
        segments: [],
        fit_hints: {
          price_rank_hint: "low",
          duration_minutes: 90,
          stops: 0,
          schedule_quality_hint: "early",
        },
      },
      hotel: {
        option_id: "H-1",
        property_name: "Goa Stay",
        category: "4-star",
        demo_rating: 4.3,
        room_type: "Standard",
        location: { city: "Goa", area: "Baga", distance_from_center_km: 1.2 },
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
        guests: 2,
        rooms: 1,
        max_guests_per_room: 2,
        amenities: ["Wi-Fi"],
        price: { nightly_price: 6000, total_stay_price: 18000, nights: 3, currency: "INR" },
        fit_hints: {
          value_hint: "Good value",
          location_convenience_hint: "Central",
          amenity_match_hint: "Essential amenities",
          stay_value_hint: "Good for short stays",
        },
      },
      stay_summary: {
        city: "Goa",
        nights: 3,
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
      },
      pricing_summary: {
        flight_total: 5000,
        hotel_total: 18000,
        estimated_trip_total: 23000,
        currency: "INR",
        notes: [],
      },
      fit_summary: { label: "VALUE", reasons: ["Strong value"] },
      explanation: ["Strong value"],
      source: { flight_source: "DEMO", hotel_source: "DEMO", trip_source_mode: "DEMO" },
    },
    {
      trip_option_id: "OPT-2",
      flight: {
        option_id: "F-2",
        airline: { code: "AI", name: "Air India" },
        flight_number: "AI 222",
        origin: { code: "HYD", city: "Hyderabad", name: "Airport" },
        destination: { code: "GOI", city: "Goa", name: "Airport" },
        departure_time: "2026-12-10T16:00:00",
        arrival_time: "2026-12-10T18:15:00",
        duration_minutes: 135,
        duration_text: "2h 15m",
        stops: 1,
        cabin_class: "Economy",
        baggage: "Cabin",
        price: { amount: 6200, currency: "INR" },
        segments: [],
        fit_hints: {
          price_rank_hint: "mid",
          duration_minutes: 135,
          stops: 1,
          schedule_quality_hint: "day",
        },
      },
      hotel: {
        option_id: "H-2",
        property_name: "Goa Comfort",
        category: "5-star",
        demo_rating: 4.7,
        room_type: "Deluxe",
        location: { city: "Goa", area: "Calangute", distance_from_center_km: 2.1 },
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
        guests: 2,
        rooms: 1,
        max_guests_per_room: 2,
        amenities: ["Wi-Fi"],
        price: { nightly_price: 7200, total_stay_price: 21600, nights: 3, currency: "INR" },
        fit_hints: {
          value_hint: "Premium",
          location_convenience_hint: "Good",
          amenity_match_hint: "Rich amenities",
          stay_value_hint: "Comfortable",
        },
      },
      stay_summary: {
        city: "Goa",
        nights: 3,
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
      },
      pricing_summary: {
        flight_total: 6200,
        hotel_total: 21600,
        estimated_trip_total: 27800,
        currency: "INR",
        notes: [],
      },
      fit_summary: { label: "COMFORT", reasons: ["Comfort"] },
      explanation: ["Comfort"],
      source: { flight_source: "DEMO", hotel_source: "DEMO", trip_source_mode: "DEMO" },
    },
  ],
  metadata: {
    option_count: 2,
    option_limit: 5,
    ordering_strategy: ["estimated_trip_total_asc"],
    combination_strategy: "bounded",
    generated_at: "2026-08-26T00:00:00Z",
  },
  source: {
    source_mode: "DEMO",
    flight_source: { source_mode: "DEMO", provider_id: "demo_flight_provider", provider_name: "Demo" },
    hotel_source: { source_mode: "DEMO", provider_id: "demo_hotel_provider", provider_name: "Demo" },
  },
  domain_outcomes: [
    { domain: "flight", status: "SUCCESS", result_count: 2, message: "ok" },
    { domain: "hotel", status: "SUCCESS", result_count: 2, message: "ok" },
  ],
  warnings: [],
};

const multiResponse: MultiCityPlanningResponse = {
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
    ],
    stays: [
      {
        sequence: 1,
        destination: "DEL",
        destination_city: "Delhi",
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
        travelers: 2,
        rooms: 1,
      },
    ],
  },
  trip_options: [
    {
      multi_city_option_id: "MC-1",
      route: "HYD -> DEL",
      legs: [
        {
          sequence: 1,
          origin_airport_code: "HYD",
          destination_airport_code: "DEL",
          departure_date: "2026-12-10",
          flight: singleResponse.trip_options[0].flight,
        },
      ],
      stays: [
        {
          sequence: 1,
          destination_city: "Delhi",
          check_in_date: "2026-12-10",
          check_out_date: "2026-12-13",
          travelers: 2,
          rooms: 1,
          hotel: { ...singleResponse.trip_options[0].hotel, location: { ...singleResponse.trip_options[0].hotel.location, city: "Delhi" } },
        },
      ],
      pricing_summary: {
        flight_total: 5000,
        hotel_total: 18000,
        estimated_trip_total: 23000,
        currency: "INR",
        notes: [],
      },
      fit_summary: { label: "BALANCED", reasons: ["Balanced"] },
      explanation: ["Balanced"],
      source: { flight_source: "DEMO", hotel_source: "DEMO", trip_source_mode: "DEMO" },
    },
  ],
  metadata: {
    option_count: 1,
    option_limit: 8,
    max_flights_per_leg: 2,
    max_hotels_per_stay: 2,
    ordering_strategy: ["priority_balanced"],
    combination_strategy: "bounded",
    generated_at: "2026-08-26T00:00:00Z",
  },
  source: { source_mode: "DEMO", flight_source_modes: ["DEMO"], hotel_source_modes: ["DEMO"] },
  domain_outcomes: [
    { scope: "LEG", sequence: 1, domain: "flight", status: "SUCCESS", result_count: 1, message: "ok" },
  ],
  can_generate_complete_journeys: true,
  warnings: [],
};

describe("decisionBrief builder", () => {
  it("selects best preference match deterministically", () => {
    const brief = buildSingleTripDecisionBrief(
      singleResponse,
      new Map([
        ["OPT-1", fit({ score: 85, eligible: true })],
        ["OPT-2", fit({ score: 80, eligible: true })],
      ]),
      null
    );

    expect(brief.primary_signal).toBe("BEST_PREFERENCE_MATCH");
    expect(brief.selected_option_id).toBe("OPT-1");
    expect(brief.personalization.headline).toMatch(/based on what you told us/i);
  });

  it("never promotes ineligible option as positive primary decision", () => {
    const brief = buildSingleTripDecisionBrief(
      singleResponse,
      new Map([
        ["OPT-1", fit({ score: 90, eligible: false, hard_constraints: [{ constraint_id: "maximum_budget_inr", label: "Maximum budget", satisfied: false, actual_value: "INR 23,000", requested_value: "INR 20,000", explanation: "exceeds" }] })],
        ["OPT-2", fit({ score: 70, eligible: true })],
      ]),
      "OPT-1"
    );

    expect(brief.primary_signal).toBe("INELIGIBLE");
    expect(brief.eligible).toBe(false);
    expect(brief.warnings.join(" ")).toMatch(/ineligible/i);
    expect(brief.personalization.details.join(" ")).toMatch(/most restrictive requirement/i);
  });

  it("builds deterministic trade-offs against canonical comparators", () => {
    const brief = buildSingleTripDecisionBrief(
      singleResponse,
      new Map([
        ["OPT-1", fit({ score: 70, eligible: true })],
        ["OPT-2", fit({ score: 80, eligible: true })],
      ]),
      "OPT-2"
    );

    expect(brief.tradeoffs.some((item) => item.metric === "cost")).toBe(true);
    expect(brief.tradeoffs.some((item) => item.metric === "duration")).toBe(true);
    expect(brief.tradeoffs.some((item) => item.metric === "stops")).toBe(true);
  });

  it("keeps repeated execution stable", () => {
    const evaluations = new Map([
      ["OPT-1", fit({ score: 82, eligible: true })],
      ["OPT-2", fit({ score: 82, eligible: true })],
    ]);

    const first = buildSingleTripDecisionBrief(singleResponse, evaluations, null);
    const second = buildSingleTripDecisionBrief(singleResponse, evaluations, null);

    expect(first).toEqual(second);
  });

  it("keeps deterministic tie-break ranking context when scores are equal", () => {
    const brief = buildSingleTripDecisionBrief(
      singleResponse,
      new Map([
        ["OPT-1", fit({ score: 82, eligible: true, ranking_reasons: ["Tie-break by lower total cost."] })],
        ["OPT-2", fit({ score: 82, eligible: true, ranking_reasons: ["Tie-break by lower total cost."] })],
      ]),
      "OPT-1"
    );

    expect(brief.personalization.details.join(" ")).toMatch(/ranking logic/i);
  });

  it("handles missing metrics safely for multi-city", () => {
    const brief = buildMultiCityDecisionBrief(multiResponse, new Map(), null);
    expect(brief.primary_signal).not.toBe("UNAVAILABLE");
    expect(brief.baseline.status).toBe("NO_BASELINE");
  });

  it("uses a real baseline context when available", () => {
    const brief = buildSingleTripDecisionBrief(
      singleResponse,
      new Map([
        ["OPT-1", fit({ score: 84, eligible: true })],
        ["OPT-2", fit({ score: 76, eligible: true })],
      ]),
      "OPT-2",
      {
        journey_kind: "SINGLE_TRIP",
        option_id: "OPT-1",
        source_label: "Saved scenario baseline: Goa - Balanced",
      }
    );

    expect(brief.baseline.status).toBe("AVAILABLE");
    expect(brief.baseline.source_label).toMatch(/saved scenario baseline/i);
    expect(brief.baseline.summary).toMatch(/compared with your baseline/i);
    expect(brief.baseline.details.join(" ")).toMatch(/baseline/i);
  });

  it("handles unavailable baseline option safely", () => {
    const brief = buildSingleTripDecisionBrief(
      singleResponse,
      new Map(),
      "OPT-1",
      {
        journey_kind: "SINGLE_TRIP",
        option_id: "MISSING-OPT",
        source_label: "Saved scenario baseline",
      }
    );

    expect(brief.baseline.status).toBe("UNAVAILABLE");
    expect(brief.baseline.summary).toMatch(/temporarily unavailable/i);
  });

  it("keeps incompatible baseline context safe", () => {
    const brief = buildSingleTripDecisionBrief(
      singleResponse,
      new Map(),
      "OPT-1",
      {
        journey_kind: "MULTI_CITY",
        option_id: "MC-1",
        source_label: "Workspace baseline",
      }
    );

    expect(brief.baseline.status).toBe("INCOMPATIBLE");
    expect(brief.baseline.summary).toMatch(/not compatible/i);
  });

  it("keeps baseline-aware decision output deterministic across repeated execution", () => {
    const evaluations = new Map([
      ["OPT-1", fit({ score: 83, eligible: true })],
      ["OPT-2", fit({ score: 81, eligible: true })],
    ]);
    const baseline = {
      journey_kind: "SINGLE_TRIP" as const,
      option_id: "OPT-1",
      source_label: "Saved scenario baseline",
    };

    const first = buildSingleTripDecisionBrief(singleResponse, evaluations, "OPT-2", baseline);
    const second = buildSingleTripDecisionBrief(singleResponse, evaluations, "OPT-2", baseline);

    expect(first).toEqual(second);
  });
});

