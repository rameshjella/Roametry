import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DecisionWorkspace } from "./DecisionWorkspace";
import type { SavedScenarioDefinition } from "./types";

const VIEWPORTS = [
  { label: "desktop", width: 1280, height: 900 },
  { label: "tablet", width: 834, height: 1112 },
  { label: "mobile", width: 390, height: 844 },
] as const;

function scenario(id: string, name: string, destination: string): SavedScenarioDefinition {
  return {
    id,
    schema_version: 2,
    name,
    journey_kind: "SINGLE_TRIP",
    base_request: {
      origin: "HYD",
      destination,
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
      best_trip_option_id: `${id}-BEST`,
      estimated_trip_total: 62500,
      flight_total: 17000,
      hotel_total: 45500,
      fit_label: "BALANCED",
      currency: "INR",
      route_summary: `HYD -> ${destination}`,
      leg_count: 1,
      stay_count: 1,
    },
    created_at: "2026-08-25T10:00:00Z",
    updated_at: "2026-08-26T10:00:00Z",
  };
}

function setViewport(width: number, height: number) {
  Object.defineProperty(window, "innerWidth", { value: width, writable: true, configurable: true });
  Object.defineProperty(window, "innerHeight", { value: height, writable: true, configurable: true });
  window.dispatchEvent(new Event("resize"));
}

afterEach(() => {
  setViewport(1280, 900);
});

describe("DecisionWorkspace responsive interaction contract", () => {
  it.each(VIEWPORTS)(
    "keeps key decision actions reachable at $label viewport",
    async ({ width, height }) => {
      setViewport(width, height);

      const longName =
        "Goa Winter Family Journey - Prioritize Walkable Stays And Calm Return Times With Deterministic Trade-offs";
      const longNameTwo =
        "Goa Winter Family Journey - Backup Option With Lower Cost And Slightly Longer Travel Time";

      render(
        <DecisionWorkspace
          scenarios={[scenario("s1", longName, "GOI"), scenario("s2", longNameTwo, "GOI")]}
          activeScenarioId={null}
          modified={false}
          onPlanFirst={() => undefined}
          onRestore={() => undefined}
          onRename={() => undefined}
          onDelete={() => undefined}
        />
      );

      expect(screen.getByRole("heading", { name: /decision workspace/i })).toBeVisible();
      expect(screen.getByLabelText(/search decisions/i)).toBeVisible();

      const firstCardHeading = screen.getByRole("heading", { name: longName });
      const firstCard = firstCardHeading.closest("article");
      if (!firstCard) {
        throw new Error("Expected first saved scenario card.");
      }

      const secondCardHeading = screen.getByRole("heading", { name: longNameTwo });
      const secondCard = secondCardHeading.closest("article");
      if (!secondCard) {
        throw new Error("Expected second saved scenario card.");
      }

      const user = userEvent.setup();
      await user.click(within(firstCard).getByRole("button", { name: /compare/i }));
      await user.click(within(secondCard).getByRole("button", { name: /compare/i }));

      expect(within(firstCard).getByRole("button", { name: /restore and continue/i })).toBeVisible();
      expect(within(firstCard).getByRole("button", { name: /^rename$/i })).toBeVisible();
      expect(within(firstCard).getByRole("button", { name: /^delete$/i })).toBeVisible();
      expect(screen.getByLabelText(/baseline decision/i)).toBeVisible();
      expect(screen.getByRole("heading", { name: /compare saved scenarios/i })).toBeVisible();
    }
  );
});

