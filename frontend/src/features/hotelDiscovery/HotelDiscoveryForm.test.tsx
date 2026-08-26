import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HotelDiscoveryForm } from "./HotelDiscoveryForm";

const successHotelPayload = {
  slice: "BUILD-05_HOTEL_DISCOVERY",
  request: {
    destination: "Goa",
    check_in_date: "2026-11-10",
    check_out_date: "2026-11-13",
    guests: 2,
    rooms: 1,
  },
  results: [
    {
      option_id: "DEMO-GOA-1",
      property_name: "Azure Coast Retreat",
      category: "4-star",
      demo_rating: 4.4,
      room_type: "Sea View Room",
      location: { city: "Goa", area: "Candolim", distance_from_center_km: 1.6 },
      check_in_date: "2026-11-10",
      check_out_date: "2026-11-13",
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
  ],
  metadata: {
    result_count: 1,
    sort_strategy: ["total_stay_price_asc", "demo_rating_desc", "distance_asc"],
    generated_at: "2026-08-25T14:00:00",
  },
  source: {
    source_mode: "DEMO",
    provider_id: "demo_hotel_provider",
    provider_name: "Roametry Demo Hotels",
    retrieved_at: null,
  },
  warnings: ["Demo mode is active. Hotel options are deterministic sample data."],
};

describe("HotelDiscoveryForm", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders result hierarchy with fit, cost, trade-off, and provenance", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successHotelPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<HotelDiscoveryForm />);
    await fillHotelForm();

    expect(await screen.findByText(/good value/i)).toBeVisible();
    expect(screen.getByText(/inr 6,400 \/ night/i)).toBeVisible();
    expect(screen.getByText(/trade-off:/i)).toBeVisible();
    expect(screen.getByText(/demo hotel data - roametry demo hotels/i)).toBeVisible();
  });

  it("explains why no stays are available and what to change", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ...successHotelPayload,
          results: [],
          metadata: { ...successHotelPayload.metadata, result_count: 0 },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    render(<HotelDiscoveryForm />);
    await fillHotelForm();

    expect(await screen.findByText(/no hotel options found/i)).toBeVisible();
    expect(screen.getByText(/what to change/i)).toBeVisible();
  });

  it("shows sandbox provenance explicitly when provider source mode is sandbox", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ...successHotelPayload,
          source: {
            source_mode: "SANDBOX",
            provider_id: "amadeus_sandbox_hotels",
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

    render(<HotelDiscoveryForm />);
    await fillHotelForm();

    expect(await screen.findByText(/sandbox\/test hotel data/i)).toBeVisible();
    expect(screen.getByText(/amadeus self-service sandbox/i)).toBeVisible();
  });
});

async function fillHotelForm(): Promise<void> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/^hotel destination$/i), "Goa");
  await user.type(screen.getByLabelText(/^check-in date$/i), "2026-11-10");
  await user.type(screen.getByLabelText(/^check-out date$/i), "2026-11-13");
  await user.clear(screen.getByLabelText(/^guests$/i));
  await user.type(screen.getByLabelText(/^guests$/i), "2");
  await user.clear(screen.getByLabelText(/^rooms$/i));
  await user.type(screen.getByLabelText(/^rooms$/i), "1");
  await user.click(screen.getByRole("button", { name: /search stays/i }));
}

