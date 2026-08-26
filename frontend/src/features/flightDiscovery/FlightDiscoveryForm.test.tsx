import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FlightDiscoveryForm } from "./FlightDiscoveryForm";

const successFlightPayload = {
  slice: "BUILD-04_FLIGHT_DISCOVERY",
  request: {
    origin: "BLR",
    destination: "DEL",
    departure_date: "2026-10-10",
    return_date: "2026-10-14",
    travelers: 2,
    trip_type: "ROUND_TRIP",
  },
  results: [
    {
      option_id: "DEMO-BLR-DEL-1",
      airline: { code: "6E", name: "IndiGo" },
      flight_number: "6E 214",
      origin: { code: "BLR", city: "Bengaluru", name: "Kempegowda International Airport" },
      destination: { code: "DEL", city: "Delhi", name: "Indira Gandhi International Airport" },
      departure_time: "2026-10-10T07:10:00",
      arrival_time: "2026-10-10T09:55:00",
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
  ],
  metadata: {
    result_count: 1,
    sort_strategy: ["price_asc", "duration_minutes_asc", "stops_asc"],
    generated_at: "2026-08-25T14:00:00",
  },
  source: {
    source_mode: "DEMO",
    provider_id: "demo_flight_provider",
    provider_name: "Roametry Demo Flights",
    retrieved_at: null,
  },
  warnings: ["Demo mode is active. Flight options are deterministic sample data."],
};

describe("FlightDiscoveryForm", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders result hierarchy with recommendation, trade-off, and provenance", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successFlightPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<FlightDiscoveryForm />);
    await fillFlightForm();

    expect(await screen.findByText(/low value signal/i)).toBeVisible();
    expect(screen.getByText(/inr 8,450/i)).toBeVisible();
    expect(screen.getByText(/non-stop/i)).toBeVisible();
    expect(screen.getByText(/strong for:/i)).toBeVisible();
    expect(screen.getByText(/trade-off:/i)).toBeVisible();
    expect(screen.getByText(/demo flight data - roametry demo flights/i)).toBeVisible();
  });

  it("explains why no results and what to change", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ...successFlightPayload,
          results: [],
          metadata: { ...successFlightPayload.metadata, result_count: 0 },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    render(<FlightDiscoveryForm />);
    await fillFlightForm();

    expect(await screen.findByText(/no flight options found/i)).toBeVisible();
    expect(screen.getByText(/what to change/i)).toBeVisible();
  });

  it("shows sandbox provenance explicitly when provider source mode is sandbox", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ...successFlightPayload,
          source: {
            source_mode: "SANDBOX",
            provider_id: "amadeus_sandbox_flights",
            provider_name: "Amadeus Self-Service Sandbox",
            retrieved_at: "2026-08-27T09:00:00Z",
          },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    render(<FlightDiscoveryForm />);
    await fillFlightForm();

    expect(await screen.findByText(/sandbox\/test flight data/i)).toBeVisible();
    expect(screen.getByText(/amadeus self-service sandbox/i)).toBeVisible();
  });
});

async function fillFlightForm(): Promise<void> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/^flight origin$/i), "BLR");
  await user.type(screen.getByLabelText(/^flight destination$/i), "DEL");
  await user.type(screen.getByLabelText(/^departure date$/i), "2026-10-10");
  await user.type(screen.getByLabelText(/^return date$/i), "2026-10-14");
  await user.clear(screen.getByLabelText(/^traveler count$/i));
  await user.type(screen.getByLabelText(/^traveler count$/i), "2");
  await user.click(screen.getByRole("button", { name: /search flights/i }));
}

