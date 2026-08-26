import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TripPlanningForm } from "./TripPlanningForm";

const tripPayload = {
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
        option_id: "F1",
        airline: { code: "6E", name: "IndiGo" },
        flight_number: "6E 214",
        origin: { code: "HYD", city: "Hyderabad", name: "Rajiv Gandhi International Airport" },
        destination: { code: "GOI", city: "Goa", name: "Dabolim Airport" },
        departure_time: "2026-12-10T07:10:00",
        arrival_time: "2026-12-10T09:55:00",
        duration_minutes: 165,
        duration_text: "2h 45m",
        stops: 0,
        cabin_class: "Economy",
        baggage: "Cabin 7kg included",
        price: { amount: 8450, currency: "INR" },
        segments: [],
        fit_hints: {
          price_rank_hint: "low",
          duration_minutes: 165,
          stops: 0,
          schedule_quality_hint: "early",
        },
      },
      hotel: {
        option_id: "H1",
        property_name: "Azure Coast Retreat",
        category: "4-star",
        demo_rating: 4.4,
        room_type: "Sea View Room",
        location: { city: "Goa", area: "Candolim", distance_from_center_km: 1.6 },
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
        guests: 2,
        rooms: 1,
        max_guests_per_room: 2,
        amenities: ["Wi-Fi", "Breakfast", "Pool"],
        price: { nightly_price: 6400, total_stay_price: 19200, nights: 3, currency: "INR" },
        fit_hints: {
          value_hint: "Good value",
          location_convenience_hint: "Convenient location",
          amenity_match_hint: "Amenity-rich stay",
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
        flight_total: 8450,
        hotel_total: 19200,
        estimated_trip_total: 27650,
        currency: "INR",
        notes: ["Estimated trip total = flight total + hotel total stay price."],
      },
      fit_summary: { label: "VALUE", reasons: ["Strong flight value", "Good hotel value"] },
      explanation: ["Strong flight value", "Good hotel value", "Fits 3-night stay window"],
      source: { flight_source: "DEMO", hotel_source: "DEMO", trip_source_mode: "DEMO" },
    },
  ],
  metadata: {
    option_count: 1,
    option_limit: 5,
    ordering_strategy: ["estimated_trip_total_asc"],
    combination_strategy: "bounded",
    generated_at: "2026-08-25T14:00:00",
  },
  source: {
    source_mode: "DEMO",
    flight_source: { source_mode: "DEMO", provider_id: "demo_flight_provider", provider_name: "Roametry Demo Flights" },
    hotel_source: { source_mode: "DEMO", provider_id: "demo_hotel_provider", provider_name: "Roametry Demo Hotels" },
  },
  domain_outcomes: [
    { domain: "flight", status: "SUCCESS", result_count: 1, message: "Flight options available." },
    { domain: "hotel", status: "SUCCESS", result_count: 1, message: "Hotel options available." },
  ],
  warnings: [],
};

describe("TripPlanningForm real-data weather context", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.stubEnv("VITE_REAL_DATA_ENABLED", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("loads weather context after trip planning and shows provenance", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(tripPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            slice: "BUILD-39_WEATHER_CONTEXT",
            destination_city: "Goa",
            departure_date: "2026-12-10",
            return_date: "2026-12-13",
            location: {
              city: "Goa",
              latitude: 15.4909,
              longitude: 73.8278,
              timezone: "Asia/Kolkata",
            },
            days: [
              {
                date: "2026-12-10",
                temperature_max_c: 31.2,
                temperature_min_c: 24.1,
                precipitation_probability_max_pct: 70,
              },
            ],
            provenance: {
              source: "Open-Meteo",
              source_type: "external",
              data_status: "LIVE",
              freshness: "RETRIEVED",
              retrieved_at: "2026-08-26T10:00:00Z",
              attribution: "https://open-meteo.com/",
            },
            message: "Weather context loaded for your trip window.",
            warnings: [],
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }
        )
      );

    render(<TripPlanningForm />);
    await submitTripPlan();

    expect(await screen.findByText(/weather data status: live/i)).toBeVisible();
    expect(screen.getByText(/source: open-meteo/i)).toBeVisible();
    expect(screen.getByText(/rain probability up to 70%/i)).toBeVisible();

    const urls = fetchSpy.mock.calls.map((call) => String(call[0]));
    expect(urls.some((url) => url.includes("/api/v1/trips/weather-context"))).toBe(true);
  });

  it("shows retry guidance when weather context call fails", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(tripPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockRejectedValueOnce(new Error("network down"));

    render(<TripPlanningForm />);
    await submitTripPlan();

    expect(
      await screen.findByText(/unable to load weather context right now/i)
    ).toBeVisible();
    expect(screen.getByRole("button", { name: /retry weather context/i })).toBeVisible();
  });
});

async function submitTripPlan(): Promise<void> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/^trip departure date$/i), "2026-12-10");
  await user.type(screen.getByLabelText(/^trip return date$/i), "2026-12-13");
  await user.click(screen.getByRole("button", { name: /find my options/i }));

  await waitFor(() => {
    expect(screen.getByText(/selected for compare:/i)).toBeVisible();
  });
}

