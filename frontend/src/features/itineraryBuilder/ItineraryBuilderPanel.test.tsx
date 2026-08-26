import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ItineraryBuilderPanel } from "./ItineraryBuilderPanel";
import type { SavedItineraryDefinition } from "./types";

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="mock-map">{children}</div>
  ),
  TileLayer: () => null,
  Polyline: () => <div data-testid="mock-polyline" />,
  Popup: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  CircleMarker: ({
    children,
    eventHandlers,
  }: {
    children: ReactNode;
    eventHandlers?: { click?: () => void };
  }) => (
    <button type="button" onClick={() => eventHandlers?.click?.()}>
      {children}
    </button>
  ),
  useMap: () => ({
    fitBounds: vi.fn(),
  }),
}));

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
    schema_version: 4,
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
    map_points: [
      {
        id: "point-1",
        event_id: "d1-leg1",
        sequence: 1,
        day_number: 1,
        label: "Leg 1",
        latitude: 28.61,
        longitude: 77.21,
        category: "transport",
        source: "OpenStreetMap Nominatim",
        source_url: "https://nominatim.openstreetmap.org/ui/details.html?place_id=1",
      },
      {
        id: "point-2",
        event_id: "d2-placeholder",
        sequence: 2,
        day_number: 2,
        label: "DEL market",
        latitude: 28.62,
        longitude: 77.22,
        category: "culture",
        source: "OpenStreetMap Nominatim",
        source_url: "https://nominatim.openstreetmap.org/ui/details.html?place_id=2",
      },
    ],
    day_geography: [
      {
        day_number: 1,
        stop_count: 1,
        mapped_stop_count: 1,
        missing_coordinate_count: 0,
        cluster_count: 1,
        sequence_distance_km: null,
        spread_km: null,
        possible_backtracking: false,
        summary: "Stops are tightly grouped in one area (1 mapped stops).",
      },
    ],
    geographic_overview: {
      status: "AVAILABLE",
      fit: "HIGH",
      total_stops: 2,
      mapped_stops: 2,
      missing_coordinate_stops: 0,
      total_sequence_distance_km: null,
      max_day_spread_km: null,
      days_with_backtracking: [],
      tradeoff_notes: ["Mapped stops are reasonably grouped for this plan."],
    },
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
            place: {
              name: "DEL",
              category: "transport",
              latitude: 28.61,
              longitude: 77.21,
              distance_from_center_km: 0,
              source: "OpenStreetMap Nominatim",
              source_url: "https://nominatim.openstreetmap.org/ui/details.html?place_id=1",
            },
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
            place: {
              name: "DEL market",
              category: "culture",
              latitude: 28.62,
              longitude: 77.22,
              distance_from_center_km: 2,
              source: "OpenStreetMap Nominatim",
              source_url: "https://nominatim.openstreetmap.org/ui/details.html?place_id=2",
            },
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
    expect(screen.getByRole("heading", { name: /trip map/i })).toBeVisible();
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

  it("syncs itinerary item actions with selected map place details", async () => {
    render(
      <ItineraryBuilderPanel
        itinerary={itineraryFixture()}
        onStatusChange={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    await user.click(screen.getAllByRole("button", { name: /show on map/i })[0]);

    expect(await screen.findByRole("heading", { name: /leg 1/i })).toBeVisible();
    expect(screen.getByText(/day 1 planned stop/i)).toBeVisible();
  });

  it("applies day filtering across map and itinerary timeline", async () => {
    render(
      <ItineraryBuilderPanel
        itinerary={itineraryFixture()}
        onStatusChange={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("tab", { name: /day 2/i }));

    expect(screen.getByRole("heading", { name: /day 2 -/i })).toBeVisible();
    expect(screen.queryByRole("heading", { name: /day 1 -/i })).not.toBeInTheDocument();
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

