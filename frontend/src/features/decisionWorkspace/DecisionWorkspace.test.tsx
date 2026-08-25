import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DecisionWorkspace } from "./DecisionWorkspace";
import type { SavedScenarioDefinition } from "./types";

function buildScenario(id: string, name: string): SavedScenarioDefinition {
  return {
    id,
    schema_version: 1,
    name,
    base_request: {
      origin: "HYD",
      destination: "GOI",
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
      best_trip_option_id: "A",
      estimated_trip_total: 28000,
      flight_total: 9000,
      hotel_total: 19000,
      fit_label: "BALANCED",
      currency: "INR",
    },
    created_at: "2026-08-25T10:00:00Z",
    updated_at: "2026-08-25T10:00:00Z",
  };
}

describe("DecisionWorkspace", () => {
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

  it("enforces max saved-scenario compare selection of 3", async () => {
    const scenarios = [
      buildScenario("1", "A"),
      buildScenario("2", "B"),
      buildScenario("3", "C"),
      buildScenario("4", "D"),
    ];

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
    const selectButtons = screen.getAllByRole("button", { name: /^select$/i });
    await user.click(selectButtons[0]);
    await user.click(selectButtons[1]);
    await user.click(selectButtons[2]);
    await user.click(selectButtons[3]);

    expect(screen.getByText(/selected for compare: 3/i)).toBeVisible();
    expect(screen.getByText(/up to 3 saved scenarios/i)).toBeVisible();
  });

  it("supports restore, rename, and delete actions", async () => {
    const onRestore = vi.fn();
    const onRename = vi.fn();
    const onDelete = vi.fn();

    render(
      <DecisionWorkspace
        scenarios={[buildScenario("1", "Goa - Balanced")]}
        activeScenarioId={null}
        modified={false}
        onPlanFirst={vi.fn()}
        onRestore={onRestore}
        onRename={onRename}
        onDelete={onDelete}
      />
    );

    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /open plan/i }));
    expect(onRestore).toHaveBeenCalledWith("1");

    await user.click(screen.getByRole("button", { name: /rename/i }));
    const renameInput = screen.getByLabelText(/new name/i);
    await user.clear(renameInput);
    await user.type(renameInput, "Goa - Comfort");
    await user.click(screen.getByRole("button", { name: /apply/i }));
    expect(onRename).toHaveBeenCalledWith("1", "Goa - Comfort");

    await user.click(screen.getByRole("button", { name: /delete/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));
    expect(onDelete).toHaveBeenCalledWith("1");
  });
});

