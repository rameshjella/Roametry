import { render, screen, waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MultiCityPlanningForm } from "./MultiCityPlanningForm";

const successPayload = {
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
        departure_date: "2026-12-13",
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
        check_out_date: "2026-12-13",
        travelers: 2,
        rooms: 1,
      },
      {
        sequence: 2,
        destination: "GOI",
        destination_city: "Goa",
        check_in_date: "2026-12-13",
        check_out_date: "2026-12-16",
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
          flight: {
            option_id: "DEMO-HYD-DEL-1",
            airline: { code: "AI", name: "Air India" },
            flight_number: "AI 201",
            origin: { code: "HYD", city: "Hyderabad", name: "Airport" },
            destination: { code: "DEL", city: "Delhi", name: "Airport" },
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
          hotel: {
            option_id: "DEMO-DEL-1",
            property_name: "City Central",
            category: "4-star",
            demo_rating: 4.5,
            room_type: "Deluxe",
            location: { city: "Delhi", area: "Center", distance_from_center_km: 1.2 },
            check_in_date: "2026-12-10",
            check_out_date: "2026-12-13",
            guests: 2,
            rooms: 1,
            max_guests_per_room: 2,
            amenities: ["Wi-Fi"],
            price: { nightly_price: 6500, total_stay_price: 19500, nights: 3, currency: "INR" },
            fit_hints: {
              value_hint: "Good value",
              location_convenience_hint: "Convenient location",
              amenity_match_hint: "Comfortable essentials",
              stay_value_hint: "Good for short stays",
            },
          },
        },
      ],
      pricing_summary: {
        flight_total: 16000,
        hotel_total: 38000,
        estimated_trip_total: 54000,
        currency: "INR",
        notes: [],
      },
      fit_summary: { label: "VALUE", reasons: ["Strong value"] },
      explanation: ["Lower overall trip cost"],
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
    generated_at: "2026-08-25T14:00:00",
  },
  source: {
    source_mode: "DEMO",
    flight_source_modes: ["DEMO"],
    hotel_source_modes: ["DEMO"],
  },
  domain_outcomes: [
    {
      scope: "LEG",
      sequence: 1,
      domain: "flight",
      status: "SUCCESS",
      result_count: 1,
      message: "Flight options available for this leg.",
    },
  ],
  can_generate_complete_journeys: true,
  warnings: [],
};

describe("MultiCityPlanningForm", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("renders journey builder with editable legs and stays", () => {
    render(<MultiCityPlanningForm />);

    expect(screen.getByRole("heading", { name: /multi-city journey planner/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /your journey/i })).toBeVisible();
    expect(screen.getByRole("button", { name: /find my options/i })).toBeVisible();
    expect(screen.getAllByText(/^leg\s[0-9]+$/i).length).toBe(2);
    expect(screen.getAllByText(/^stay\s[0-9]+$/i).length).toBe(2);
  });

  it("adds and removes stops deterministically", async () => {
    render(<MultiCityPlanningForm />);

    await userEvent.click(screen.getByRole("button", { name: /add another stop/i }));
    expect(screen.getAllByText(/^leg\s[0-9]+$/i).length).toBe(3);

    await userEvent.click(screen.getByRole("button", { name: /remove leg 3/i }));
    expect(screen.getAllByText(/^leg\s[0-9]+$/i).length).toBe(2);
  });

  it("submits and renders multi-city results", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<MultiCityPlanningForm />);
    await fillRequiredDates();
    await userEvent.click(screen.getByRole("button", { name: /^find my options$/i }));

    expect(await screen.findByText(/hyd -> del -> goi/i)).toBeVisible();
    expect(screen.getByText(/inr 54,000/i)).toBeVisible();
  });

  it("renders validation errors", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            type: "VALIDATION_ERROR",
            message: "validation",
            details: [
              {
                code: "LEG_CONTINUITY_INVALID",
                field: "legs[1]",
                message: "Leg continuity is invalid.",
                severity: "error",
              },
            ],
          },
        }),
        {
          status: 422,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    render(<MultiCityPlanningForm />);
    await fillRequiredDates();
    await userEvent.click(screen.getByRole("button", { name: /^find my options$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/leg continuity is invalid/i);
  });

  it("renders partial success and empty states", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...successPayload,
            planning_status: "PARTIAL_SUCCESS",
            trip_options: [],
          }),
          {
            status: 207,
            headers: { "Content-Type": "application/json" },
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...successPayload,
            planning_status: "EMPTY",
            trip_options: [],
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }
        )
      );

    render(<MultiCityPlanningForm />);

    await fillRequiredDates();
    await userEvent.click(screen.getByRole("button", { name: /^find my options$/i }));
    expect(await screen.findByText(/partial multi-city results/i)).toBeVisible();

    await fillRequiredDates();
    await userEvent.click(screen.getByRole("button", { name: /^find my options$/i }));
    expect(await screen.findByText(/no complete journey options found/i)).toBeVisible();
  });

  it("renders loading and api error states", async () => {
    let resolveFetch: ((value: Response) => void) | null = null;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    vi.spyOn(globalThis, "fetch")
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { type: "PROVIDER_ERROR", message: "failed", details: [] },
          }),
          {
            status: 502,
            headers: { "Content-Type": "application/json" },
          }
        )
      );

    render(<MultiCityPlanningForm />);

    await fillRequiredDates();
    await userEvent.click(screen.getByRole("button", { name: /^find my options$/i }));
    expect(screen.getByText(/validating leg order and dates/i)).toBeVisible();

    resolveFetch?.(
      new Response(JSON.stringify(successPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    await waitFor(() => {
      expect(screen.getByText(/hyd -> del -> goi/i)).toBeVisible();
    });

    await fillRequiredDates();
    await userEvent.click(screen.getByRole("button", { name: /^find my options$/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/multi-city planning is unavailable/i);
  });

  it("saves and restores a multi-city decision with recalculation", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    const view = render(<MultiCityPlanningForm />);
    await fillRequiredDates();
    await userEvent.click(screen.getByRole("button", { name: /^find my options$/i }));

    await userEvent.click(await screen.findByRole("button", { name: /select for compare/i }));
    await userEvent.click((await screen.findAllByRole("button", { name: /^save scenario$/i }))[0]);
    const dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /^save scenario$/i }));

    const raw = window.localStorage.getItem("roametry.saved_scenarios.v1");
    const saved = raw ? (JSON.parse(raw) as Array<{ id: string }>) : [];
    const savedId = saved[0]?.id;
    expect(savedId).toBeTruthy();

    view.rerender(<MultiCityPlanningForm restoreScenarioRequestId={savedId} />);
    expect(await screen.findByText(/restored and recalculated/i)).toBeVisible();
  });

  it("marks restored multi-city decision as modified and supports discard", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    render(<MultiCityPlanningForm />);
    await fillRequiredDates();
    await userEvent.click(screen.getByRole("button", { name: /^find my options$/i }));
    await userEvent.click((await screen.findAllByRole("button", { name: /^save scenario$/i }))[0]);
    const dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /^save scenario$/i }));

    const travelers = screen.getByLabelText(/^journey travelers$/i);
    await userEvent.clear(travelers);
    await userEvent.type(travelers, "3");

    expect(screen.getByRole("button", { name: /discard changes/i })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: /discard changes/i }));
    expect(await screen.findByText(/restored and recalculated/i)).toBeVisible();
  });
});

async function fillRequiredDates(): Promise<void> {
  const departureDates = screen.getAllByLabelText(/^leg departure date$/i);
  await userEvent.clear(departureDates[0]);
  await userEvent.type(departureDates[0], "2026-12-10");
  await userEvent.clear(departureDates[1]);
  await userEvent.type(departureDates[1], "2026-12-13");

  const checkIns = screen.getAllByLabelText(/^check-in$/i);
  await userEvent.clear(checkIns[0]);
  await userEvent.type(checkIns[0], "2026-12-10");
  await userEvent.clear(checkIns[1]);
  await userEvent.type(checkIns[1], "2026-12-13");

  const checkOuts = screen.getAllByLabelText(/^check-out$/i);
  await userEvent.clear(checkOuts[0]);
  await userEvent.type(checkOuts[0], "2026-12-13");
  await userEvent.clear(checkOuts[1]);
  await userEvent.type(checkOuts[1], "2026-12-16");
}

