import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DecisionWorkspace } from "./DecisionWorkspace";
import type { SavedScenarioDefinition } from "./types";

function buildScenario(
  id: string,
  name: string,
  destination: string,
  priority: "LOWEST_COST" | "BALANCED" | "COMFORT",
  total: number,
  createdAt: string,
  updatedAt: string
): SavedScenarioDefinition {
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
      budget_limit: priority === "LOWEST_COST" ? 50000 : null,
      priority,
    },
    selected_option_ids: [],
    snapshot: {
      best_trip_option_id: `${id}-BEST`,
      estimated_trip_total: total,
      flight_total: 9000,
      hotel_total: total - 9000,
      fit_label: priority === "LOWEST_COST" ? "VALUE" : priority,
      currency: "INR",
      route_summary: `HYD -> ${destination}`,
      leg_count: 1,
      stay_count: 1,
    },
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

function buildMultiCityScenario(
  id: string,
  name: string,
  total: number,
  createdAt: string,
  updatedAt: string
): SavedScenarioDefinition {
  return {
    id,
    schema_version: 2,
    name,
    journey_kind: "MULTI_CITY",
    multi_city_request: {
      travelers: 2,
      rooms: 1,
      trip_type: "ONE_WAY",
      priority: "BALANCED",
      budget_limit: null,
      legs: [
        { sequence: 1, origin: "HYD", destination: "DEL", departure_date: "2026-12-10" },
        { sequence: 2, origin: "DEL", destination: "GOI", departure_date: "2026-12-13" },
      ],
      stays: [
        {
          sequence: 1,
          destination: "DEL",
          check_in_date: "2026-12-10",
          check_out_date: "2026-12-13",
          travelers: null,
          rooms: null,
        },
      ],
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
      estimated_trip_total: total,
      flight_total: 19000,
      hotel_total: total - 19000,
      fit_label: "BALANCED",
      currency: "INR",
      route_summary: "HYD -> DEL -> GOI",
      leg_count: 2,
      stay_count: 1,
    },
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

const scenarios = [
  buildScenario("1", "Goa - Value", "GOI", "LOWEST_COST", 48000, "2026-08-20T10:00:00Z", "2026-08-25T10:00:00Z"),
  buildScenario("2", "Goa - Balanced", "GOI", "BALANCED", 62000, "2026-08-19T10:00:00Z", "2026-08-24T10:00:00Z"),
  buildScenario("3", "Jaipur - Comfort", "JAI", "COMFORT", 79000, "2026-08-18T10:00:00Z", "2026-08-23T10:00:00Z"),
  buildScenario("4", "Jaipur - Family", "JAI", "BALANCED", 68000, "2026-08-17T10:00:00Z", "2026-08-22T10:00:00Z"),
];

const mixedScenarios = [
  buildScenario("1", "Goa - Value", "GOI", "LOWEST_COST", 48000, "2026-08-20T10:00:00Z", "2026-08-25T10:00:00Z"),
  buildMultiCityScenario("mc-1", "Hyderabad to Goa", 75000, "2026-08-18T10:00:00Z", "2026-08-24T10:00:00Z"),
];

describe("DecisionWorkspace", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("renders quick decision presets with deterministic explanation", async () => {
    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const compareButtons = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);

    expect(screen.getByRole("radiogroup", { name: /decision preset/i })).toBeVisible();
    expect(screen.getByRole("radio", { name: /best balance/i })).toBeVisible();
    expect(screen.getByText(/deterministic tie-breakers/i)).toBeVisible();
  });

  it("renders a first-time empty state", () => {
    render(
      <DecisionWorkspace
        scenarios={[]}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/keep your travel decisions together/i)).toBeVisible();
    expect(screen.getByRole("button", { name: /plan your first trip/i })).toBeVisible();
  });

  it("supports case-insensitive search and clear search", async () => {
    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/search decisions/i), "goA");

    expect(screen.getByText(/matching: 2/i)).toBeVisible();

    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(screen.getByText(/matching: 4/i)).toBeVisible();
  });

  it("groups scenarios by destination", async () => {
    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await userEvent.selectOptions(screen.getByLabelText(/group by/i), "DESTINATION");

    expect(screen.getByRole("heading", { name: "GOI" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "JAI" })).toBeVisible();
  });

  it("groups scenarios by journey type", async () => {
    render(
      <DecisionWorkspace
        scenarios={mixedScenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await userEvent.selectOptions(screen.getByLabelText(/group by/i), "JOURNEY_TYPE");

    expect(screen.getByRole("heading", { name: "Single Trip" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Multi-City" })).toBeVisible();
  });

  it("blocks mixed-type comparison selection safely", async () => {
    render(
      <DecisionWorkspace
        scenarios={mixedScenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const compareButtons = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);

    expect(screen.getByText(/cannot be directly compared/i)).toBeVisible();
    expect(screen.getByText(/selected: 2 \/ 3/i)).toBeVisible();
    expect(screen.queryByLabelText(/baseline decision/i)).not.toBeInTheDocument();
  });

  it("renders explicit journey-type indicators and journey metadata", () => {
    render(
      <DecisionWorkspace
        scenarios={mixedScenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/journey type: single trip/i)).toBeVisible();
    expect(screen.getByLabelText(/journey type: multi-city/i)).toBeVisible();
    expect(screen.getByText(/flight \+ hotel/i)).toBeVisible();
    expect(screen.getByText(/2 legs \| 1 stays/i)).toBeVisible();
  });

  it("shows preference continuity messaging when saved scenario includes active preferences", () => {
    render(
      <DecisionWorkspace
        scenarios={[
          {
            ...scenarios[0],
            preferences: {
              priority: "BALANCED",
              hard_constraints: {
                maximum_budget_inr: null,
                maximum_flight_stops: 0,
                maximum_hotel_nightly_price: null,
                minimum_hotel_rating: null,
                maximum_flight_duration_minutes: null,
                maximum_rooms: null,
              },
              soft_preferences: [
                { preference_id: "FEWER_STOPS", importance: "HIGH" },
              ],
              avoid_preferences: [],
            },
          },
        ]}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/based on what you told us/i)).toBeVisible();
  });

  it("applies multiple filters and shows no-match state", async () => {
    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText(/^destination$/i), "GOI");
    await user.selectOptions(screen.getByLabelText(/^priority$/i), "COMFORT");

    expect(screen.getByText(/no decisions match these filters/i)).toBeVisible();

    await user.click(screen.getAllByRole("button", { name: /clear filters/i })[0]);
    expect(screen.getByText(/matching: 4/i)).toBeVisible();
  });

  it("supports deterministic sorting by lowest estimated total", async () => {
    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText(/sort by/i), "TOTAL_ASC");

    const headings = screen.getAllByRole("heading", { level: 3 });
    expect(headings[0]).toHaveTextContent(/goa - value/i);
  });

  it("enforces max saved-scenario compare selection of 3", async () => {
    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const compareButtons = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);
    await user.click(compareButtons[2]);
    await user.click(compareButtons[3]);

    expect(screen.getByText(/selected: 3 \/ 3/i)).toBeVisible();
    expect(screen.getByText("You can compare up to 3 saved scenarios.")).toBeVisible();
  });

  it("shows baseline selector and deterministic differences when comparing", async () => {
    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const compareButtons = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);

    expect(screen.getByLabelText(/baseline decision/i)).toBeVisible();
    expect(screen.getByRole("heading", { name: /decision matrix/i })).toBeVisible();
    expect(screen.getByText(/baseline: not set/i)).toBeVisible();
    expect(
      screen.getAllByText(/same estimated total|more than your baseline|less than your baseline/i).length
    ).toBeGreaterThan(0);
  });

  it("stores and restores baseline during the same session", async () => {
    window.sessionStorage.clear();

    const { unmount } = render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const compareButtons = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);

    await user.selectOptions(screen.getByLabelText(/baseline decision/i), "2");
    expect(screen.getByText(/baseline updated for this session/i)).toBeVisible();

    unmount();

    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const compareButtonsAfter = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtonsAfter[0]);
    await user.click(compareButtonsAfter[1]);
    expect(screen.getByText(/baseline restored for this session/i)).toBeVisible();
    expect(screen.getByLabelText(/baseline decision/i)).toHaveValue("2");
  });

  it("handles malformed baseline session state safely", async () => {
    window.sessionStorage.setItem("roametry.decision_workspace.baseline_session.v1", "{bad-json");

    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const compareButtons = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);

    expect(screen.getByLabelText(/baseline decision/i)).toBeVisible();
    expect(screen.queryByText(/temporarily unavailable/i)).not.toBeInTheDocument();
  });

  it("clears missing baseline id and explains state", async () => {
    window.sessionStorage.setItem(
      "roametry.decision_workspace.baseline_session.v1",
      JSON.stringify({ "saved_compare:1|2": "3" })
    );

    render(
      <DecisionWorkspace
        scenarios={scenarios}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const compareButtons = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);

    expect(screen.getByText(/baseline is no longer available/i)).toBeVisible();
  });

  it("supports restore, rename, and delete actions", async () => {
    const onRestore = vi.fn();
    const onRename = vi.fn();
    const onDelete = vi.fn();

    render(
      <DecisionWorkspace
        scenarios={[scenarios[0]]}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={onRestore}
        onRename={onRename}
        onDelete={onDelete}
      />
    );

    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(onRestore).toHaveBeenCalledWith("1");

    await user.click(screen.getByRole("button", { name: /^edit$/i }));
    const renameInput = screen.getByLabelText(/new name/i);
    await user.clear(renameInput);
    await user.type(renameInput, "Goa - Comfort");
    await user.click(screen.getByRole("button", { name: /apply/i }));
    expect(onRename).toHaveBeenCalledWith("1", "Goa - Comfort");

    await user.click(screen.getByRole("button", { name: /delete/i }));
    await user.click(
      within(screen.getByRole("group", { name: /delete confirmation/i })).getByRole("button", {
        name: /^delete$/i,
      })
    );
    expect(onDelete).toHaveBeenCalledWith("1");
  });

  it("reconciles stale compare selections when saved scenarios change", async () => {
    const { rerender } = render(
      <DecisionWorkspace
        scenarios={scenarios.slice(0, 2)}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const compareButtons = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);
    expect(screen.getByText(/selected: 2 \/ 3/i)).toBeVisible();

    rerender(
      <DecisionWorkspace
        scenarios={[scenarios[0]]}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/selection updated because some saved decisions changed/i)).toBeVisible();
    expect(screen.getByText(/selected: 1 \/ 3/i)).toBeVisible();
  });

  it("uses compare brief primary action to restore recommended scenario", async () => {
    const onRestore = vi.fn();

    render(
      <DecisionWorkspace
        scenarios={scenarios.slice(0, 2)}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={onRestore}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const user = userEvent.setup();
    const compareButtons = screen.getAllByRole("button", { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);

    await user.click(
      within(screen.getByLabelText(/saved scenario decision brief/i)).getByRole("button", {
        name: /^continue$/i,
      })
    );

    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(onRestore).toHaveBeenCalledWith("2");
  });
});
