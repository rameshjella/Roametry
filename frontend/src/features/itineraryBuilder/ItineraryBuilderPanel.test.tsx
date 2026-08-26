import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ItineraryBuilderPanel } from "./ItineraryBuilderPanel";
import type { SavedItineraryDefinition } from "./types";

function today(): string {
  const value = new Date();
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function itineraryFixture(): SavedItineraryDefinition {
  return {
    id: "it-1",
    schema_version: 2,
    scenario_id: "scenario-1",
    journey_kind: "MULTI_CITY",
    trip_name: "HYD to GOI - Multi-City",
    origin: "HYD",
    destinations: ["DEL", "GOI"],
    start_date: today(),
    end_date: "2026-12-14",
    travelers: 2,
    rooms: 1,
    trip_type: "ONE_WAY",
    selected_plan_id: "MC-1",
    decision_signal: "Best balance",
    decision_summary: "Best balance with lower stop exposure.",
    transportation_summary: "2 leg(s) | 1 stop(s) total",
    accommodation_summary: "2 stay(s)",
    trip_brief: {
      title: "HYD to GOI - Multi-City",
      journey_kind: "MULTI_CITY",
      route: "HYD -> DEL -> GOI",
      start_date: today(),
      end_date: "2026-12-14",
      travelers: 2,
      rooms: 1,
      trip_type: "ONE_WAY",
      selected_transportation: "2 leg(s) | 1 stop(s) total",
      accommodation: "2 stay(s)",
      decision_summary: "Best balance with lower stop exposure.",
      preference_summary: {
        headline: "Based on what you told us, this is the strongest fit.",
        details: ["Matched preferences: Fewer stops."],
        matched: ["Fewer stops"],
        unmet: [],
        penalties: [],
      },
      baseline: {
        source_label: null,
        summary: "Baseline comparison is not available yet.",
        details: [],
      },
      tradeoffs: [],
      caveats: ["Demo mode is active."],
      provenance_notes: ["Source mode: DEMO.", "This brief captures planning data only."],
      days: [
        {
          day_number: 1,
          date: today(),
          title: "Travel day",
          location: "HYD to DEL",
          events: [
            {
              kind: "CONFIRMED",
              title: "City transition",
              detail: "Leg 1: HYD to DEL",
            },
          ],
        },
      ],
    },
    status: "CHOSEN",
    days: [
      {
        day_number: 1,
        date: today(),
        title: "Travel day",
        location: "HYD to DEL",
        events: [
          {
            id: "d1-leg1",
            kind: "CONFIRMED",
            title: "City transition",
            detail: "Leg 1: HYD to DEL",
          },
          {
            id: "d1-context",
            kind: "USER_PROVIDED",
            title: "Trip context",
            detail: "Multi-city journey day 1",
          },
        ],
      },
      {
        day_number: 2,
        date: "2026-12-11",
        title: "Trip day",
        location: "DEL",
        events: [
          {
            id: "d2-placeholder",
            kind: "PLACEHOLDER",
            title: "Planning placeholder",
            detail: "Add day plans once bookings are confirmed.",
          },
        ],
      },
    ],
    created_at: "2026-08-25T10:00:00Z",
    updated_at: "2026-08-25T10:00:00Z",
  };
}

describe("ItineraryBuilderPanel", () => {
  const viewports = [
    { label: "mobile", width: 390, height: 844 },
    { label: "tablet", width: 834, height: 1112 },
    { label: "desktop", width: 1280, height: 900 },
  ] as const;

  const setViewport = (width: number, height: number) => {
    Object.defineProperty(window, "innerWidth", { value: width, writable: true, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: height, writable: true, configurable: true });
    window.dispatchEvent(new Event("resize"));
  };

  afterEach(() => {
    setViewport(1280, 900);
  });

  it("renders day timeline with provenance badges and current-day highlight", () => {
    render(
      <ItineraryBuilderPanel
        itinerary={itineraryFixture()}
        onStatusChange={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByRole("heading", { name: /chronological itinerary/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /trip brief/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /day-by-day itinerary/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /data and provenance notes/i })).toBeVisible();
    expect(screen.getAllByText(/location: hyd to del/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/current day/i)).toBeVisible();
    expect(screen.getAllByText(/confirmed/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/user provided/i).length).toBeGreaterThan(0);
  });

  it("supports per-day collapse and expand interactions", async () => {
    render(
      <ItineraryBuilderPanel
        itinerary={itineraryFixture()}
        onStatusChange={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const timeline = screen.getByRole("region", { name: /itinerary timeline/i });
    const firstDay = within(timeline).getByRole("heading", { name: /day 1 -/i }).closest("article");
    if (!firstDay) {
      throw new Error("Expected day card.");
    }

    await user.click(within(firstDay).getByRole("button", { name: /collapse day/i }));
    expect(within(firstDay).queryByText(/city transition:/i)).not.toBeInTheDocument();

    await user.click(within(firstDay).getByRole("button", { name: /expand day/i }));
    expect(within(firstDay).getByText(/leg 1: hyd to del/i)).toBeVisible();
  });

  it("invokes browser print for shareable trip brief export", async () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => undefined);

    render(
      <ItineraryBuilderPanel
        itinerary={itineraryFixture()}
        onStatusChange={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /print or save trip brief/i }));

    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it.each(viewports)(
    "keeps timeline and trip-brief actions reachable at $label viewport",
    ({ width, height }) => {
      setViewport(width, height);

      render(
        <ItineraryBuilderPanel
          itinerary={itineraryFixture()}
          onStatusChange={vi.fn()}
          onDelete={vi.fn()}
        />
      );

      expect(screen.getByRole("heading", { name: /trip brief/i })).toBeVisible();
      expect(screen.getByRole("heading", { name: /chronological itinerary/i })).toBeVisible();
      expect(screen.getByRole("button", { name: /print or save trip brief/i })).toBeVisible();
      expect(screen.getByRole("button", { name: /delete itinerary/i })).toBeVisible();
      expect(screen.getByRole("combobox", { name: /trip status/i })).toBeVisible();
    }
  );
});

