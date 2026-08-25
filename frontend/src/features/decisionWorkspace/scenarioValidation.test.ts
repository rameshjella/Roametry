import { describe, expect, it } from "vitest";

import { sanitizeSavedScenarios } from "./scenarioValidation";

describe("scenarioValidation", () => {
  it("keeps backward compatibility for legacy single-trip records", () => {
    const sanitized = sanitizeSavedScenarios([
      {
        id: "legacy-1",
        schema_version: 1,
        name: "  Goa   Legacy  ",
        base_request: {
          origin: "HYD",
          destination: "GOI",
          departure_date: "2026-12-10",
          return_date: "2026-12-13",
          travelers: 2,
          rooms: 1,
          trip_type: "ROUND_TRIP",
        },
        scenario: {
          travelers: null,
          rooms: null,
          budget_limit: null,
          priority: "BALANCED",
        },
        selected_option_ids: ["A", "A"],
        snapshot: {
          best_trip_option_id: null,
          estimated_trip_total: null,
          flight_total: null,
          hotel_total: null,
          fit_label: null,
          currency: "INR",
        },
        created_at: "2026-08-25T10:00:00Z",
        updated_at: "2026-08-25T10:00:00Z",
      },
    ]);

    expect(sanitized).toHaveLength(1);
    expect(sanitized[0].journey_kind).toBe("SINGLE_TRIP");
    expect(sanitized[0].schema_version).toBe(2);
    expect(sanitized[0].name).toBe("Goa Legacy");
    expect(sanitized[0].selected_option_ids).toEqual(["A"]);
  });

  it("accepts valid multi-city records", () => {
    const sanitized = sanitizeSavedScenarios([
      {
        id: "mc-1",
        schema_version: 2,
        name: "Hyderabad to Goa",
        journey_kind: "MULTI_CITY",
        multi_city_request: {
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
            },
            {
              sequence: 2,
              origin: "DEL",
              destination: "GOI",
              departure_date: "2026-12-13",
            },
          ],
          stays: [
            {
              sequence: 1,
              destination: "DEL",
              check_in_date: "2026-12-10",
              check_out_date: "2026-12-13",
              travelers: null,
              rooms: null,
            },
          ],
        },
        scenario: {
          travelers: null,
          rooms: null,
          budget_limit: null,
          priority: "BALANCED",
        },
        selected_option_ids: ["MC-1"],
        snapshot: {
          best_trip_option_id: "MC-1",
          estimated_trip_total: 50000,
          flight_total: 20000,
          hotel_total: 30000,
          fit_label: "BALANCED",
          currency: "INR",
          route_summary: "HYD -> DEL -> GOI",
          leg_count: 2,
          stay_count: 1,
        },
        created_at: "2026-08-25T10:00:00Z",
        updated_at: "2026-08-25T10:00:00Z",
      },
    ]);

    expect(sanitized).toHaveLength(1);
    expect(sanitized[0].journey_kind).toBe("MULTI_CITY");
  });

  it("keeps optional preference profile when valid", () => {
    const sanitized = sanitizeSavedScenarios([
      {
        id: "pref-1",
        schema_version: 2,
        name: "Goa constrained",
        journey_kind: "SINGLE_TRIP",
        base_request: {
          origin: "HYD",
          destination: "GOI",
          departure_date: "2026-12-10",
          return_date: "2026-12-13",
          travelers: 2,
          rooms: 1,
          trip_type: "ROUND_TRIP",
        },
        scenario: {
          travelers: null,
          rooms: null,
          budget_limit: null,
          priority: "BALANCED",
        },
        selected_option_ids: [],
        snapshot: {
          best_trip_option_id: null,
          estimated_trip_total: null,
          flight_total: null,
          hotel_total: null,
          fit_label: null,
          currency: "INR",
        },
        preferences: {
          priority: "COMFORT",
          hard_constraints: {
            maximum_budget_inr: 50000,
            maximum_flight_stops: 1,
            maximum_hotel_nightly_price: null,
            minimum_hotel_rating: null,
            maximum_flight_duration_minutes: null,
            maximum_rooms: null,
          },
          soft_preferences: [{ preference_id: "FEWER_STOPS", importance: "HIGH" }],
          avoid_preferences: [{ preference_id: "AVOID_STOPS", importance: "MEDIUM" }],
        },
        created_at: "2026-08-25T10:00:00Z",
        updated_at: "2026-08-25T10:00:00Z",
      },
    ]);

    expect(sanitized).toHaveLength(1);
    expect(sanitized[0].preferences?.priority).toBe("COMFORT");
  });

  it("drops malformed records safely", () => {
    const sanitized = sanitizeSavedScenarios([
      { bad: true },
      {
        id: "mc-bad",
        schema_version: 2,
        name: "bad",
        journey_kind: "MULTI_CITY",
      },
    ]);

    expect(sanitized).toEqual([]);
  });
});

