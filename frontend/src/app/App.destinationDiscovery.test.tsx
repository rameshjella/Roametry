import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App";

describe("App destination discovery handoff", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.location.hash = "";
  });

  it("passes selected destination into the canonical trip planner", async () => {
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

    render(<App />);

    await userEvent.click(screen.getByRole("link", { name: /^explore$/i }));
    await userEvent.type(screen.getByLabelText(/where do you want to go/i), "Goa");
    await userEvent.click(screen.getByRole("button", { name: /search destinations/i }));

    const resultCard = (await screen.findByRole("heading", { name: /^goa$/i })).closest("article");
    if (!resultCard) {
      throw new Error("Expected destination result card.");
    }
    await userEvent.click(within(resultCard).getByRole("button", { name: /explore destination/i }));
    await userEvent.click(screen.getByRole("button", { name: /plan this destination/i }));

    expect(screen.getByText(/discovery selected goa/i)).toBeVisible();
    expect(screen.getByLabelText(/^trip destination$/i)).toHaveValue("Goa");
  });
});

