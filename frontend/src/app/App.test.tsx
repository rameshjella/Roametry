import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App";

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
      destination: {
        code: "DEL",
        city: "Delhi",
        name: "Indira Gandhi International Airport",
      },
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
  },
  warnings: ["Demo mode is active. Flight options are deterministic sample data."],
};

describe("App flight discovery", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders flight search inputs and keeps planning preview visible", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: /discover flight options/i })).toBeVisible();
    expect(screen.getByLabelText(/^flight origin$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^flight destination$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^departure date$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^return date$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^traveler count$/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /planning preview/i })).toBeVisible();
  });

  it("submits valid search and renders comparable flight result data", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successFlightPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);
    await fillAndSubmitFlightForm();

    expect(await screen.findByText(/indigo 6e 214/i)).toBeVisible();
    expect(screen.getByText(/blr - del/i)).toBeVisible();
    expect(screen.getByText(/inr 8,450/i)).toBeVisible();
    expect(screen.getByText(/demo flight data/i)).toBeVisible();
  });

  it("shows loading state while search request is pending", async () => {
    let resolveFetch: ((value: Response) => void) | null = null;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    vi.spyOn(globalThis, "fetch").mockReturnValue(pending);

    render(<App />);
    await fillAndSubmitFlightForm();

    expect(screen.getByRole("status")).toHaveTextContent(/exploring flight options/i);

    resolveFetch?.(
      new Response(JSON.stringify(successFlightPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    await waitFor(() => {
      expect(screen.getByText(/demo flight data/i)).toBeVisible();
    });
  });

  it("renders validation error returned by API", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            type: "VALIDATION_ERROR",
            message: "Flight search validation failed.",
            details: [
              {
                code: "ROUTE_INVALID",
                field: "destination",
                message: "Origin and destination must be different.",
              },
            ],
          },
        }),
        { status: 422, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<App />);
    await fillAndSubmitFlightForm({ destination: "BLR" });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /please review your flight search/i
    );
    expect(screen.getAllByText(/origin and destination must be different/i).length).toBeGreaterThan(0);
  });

  it("renders API failure state", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));

    render(<App />);
    await fillAndSubmitFlightForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(/flight search is unavailable/i);
  });

  it("renders empty-result guidance", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ ...successFlightPayload, results: [], metadata: { ...successFlightPayload.metadata, result_count: 0 } }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<App />);
    await fillAndSubmitFlightForm();

    expect(await screen.findByText(/no flight options found/i)).toBeVisible();
    expect(screen.getByText(/try another airport pair or date range/i)).toBeVisible();
  });
});

async function fillAndSubmitFlightForm(
  overrides?: Partial<{ origin: string; destination: string; departure: string; returnDate: string; travelers: string }>
) {
  const user = userEvent.setup();
  const values = {
    origin: overrides?.origin ?? "BLR",
    destination: overrides?.destination ?? "DEL",
    departure: overrides?.departure ?? "2026-10-10",
    returnDate: overrides?.returnDate ?? "2026-10-14",
    travelers: overrides?.travelers ?? "2",
  };

  await user.type(screen.getByLabelText(/^flight origin$/i), values.origin);
  await user.type(screen.getByLabelText(/^flight destination$/i), values.destination);
  await user.type(screen.getByLabelText(/^departure date$/i), values.departure);
  await user.type(screen.getByLabelText(/^return date$/i), values.returnDate);

  const travelers = screen.getByLabelText(/^traveler count$/i);
  await user.clear(travelers);
  await user.type(travelers, values.travelers);

  await user.click(screen.getByRole("button", { name: /search flights/i }));
}
