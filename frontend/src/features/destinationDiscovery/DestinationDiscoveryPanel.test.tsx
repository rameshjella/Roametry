import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DestinationDiscoveryPanel } from "./DestinationDiscoveryPanel";

describe("DestinationDiscoveryPanel", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders initial discovery state", () => {
    render(<DestinationDiscoveryPanel onPlanDestination={() => undefined} />);

    expect(screen.getByRole("heading", { name: /destination discovery/i })).toBeVisible();
    expect(screen.getByLabelText(/where do you want to go/i)).toBeVisible();
    expect(screen.getByRole("button", { name: /search destinations/i })).toBeVisible();
  });

  it("searches, shows result details, and emits plan handoff", async () => {
    const onPlanDestination = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          slice: "BUILD-40_DESTINATION_DISCOVERY",
          search_status: "SUCCESS",
          query: "Goa",
          results: [
            {
              id: "OpenStreetMap Nominatim:1001",
              name: "Goa",
              canonical_display_name: "Goa, India",
              city_or_locality: "Goa",
              region: "Goa",
              country: "India",
              latitude: 15.3004,
              longitude: 74.0855,
              destination_type: "administrative",
              source: "OpenStreetMap Nominatim",
              source_id: "1001",
            },
          ],
          metadata: {
            result_count: 1,
            result_limit: 8,
            ordering_strategy: ["provider_relevance_order"],
            deduplication_strategy: ["provider_name_plus_provider_id"],
            generated_at: "2026-08-26T10:00:00Z",
          },
          provenance: {
            provider_id: "nominatim",
            provider_name: "OpenStreetMap Nominatim",
            source_mode: "LIVE",
            freshness: "RETRIEVED",
            retrieved_at: "2026-08-26T10:00:00Z",
            attribution: "https://www.openstreetmap.org/copyright",
          },
          message: "Found 1 destination match(es).",
          warnings: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<DestinationDiscoveryPanel onPlanDestination={onPlanDestination} />);

    await userEvent.type(screen.getByLabelText(/where do you want to go/i), "Goa");
    await userEvent.click(screen.getByRole("button", { name: /search destinations/i }));

    expect(await screen.findByText(/source mode: live/i)).toBeVisible();
    const resultCard = screen.getByRole("heading", { name: /^goa$/i }).closest("article");
    if (!resultCard) {
      throw new Error("Expected destination result card.");
    }

    await userEvent.click(within(resultCard).getByRole("button", { name: /explore destination/i }));
    await userEvent.click(screen.getByRole("button", { name: /plan this destination/i }));

    expect(onPlanDestination).toHaveBeenCalledTimes(1);
    expect(onPlanDestination.mock.calls[0][0].name).toBe("Goa");
  });

  it("shows user-safe unavailable state on provider failure", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));

    render(<DestinationDiscoveryPanel onPlanDestination={() => undefined} />);

    await userEvent.type(screen.getByLabelText(/where do you want to go/i), "Goa");
    await userEvent.click(screen.getByRole("button", { name: /search destinations/i }));

    expect(await screen.findByText(/destination search unavailable/i)).toBeVisible();
    expect(screen.getByText(/no fallback demo destinations are shown/i)).toBeVisible();
  });
});

