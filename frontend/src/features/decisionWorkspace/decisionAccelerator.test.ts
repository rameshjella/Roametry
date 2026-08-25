import { describe, expect, it } from "vitest";

import {
  availablePresets,
  buildWhatChangedLines,
  rankScenariosByPreset,
} from "./decisionAccelerator";
import type { SavedScenarioDefinition } from "./types";

function buildScenario(
  id: string,
  name: string,
  total: number | null,
  fit: "VALUE" | "BALANCED" | "COMFORT" | null,
  priority: "LOWEST_COST" | "BALANCED" | "COMFORT",
  travelers = 2,
  rooms = 1
): SavedScenarioDefinition {
  return {
    id,
    schema_version: 2,
    name,
    journey_kind: "SINGLE_TRIP",
    base_request: {
      origin: "HYD",
      destination: "GOI",
      departure_date: "2026-12-10",
      return_date: "2026-12-13",
      travelers,
      rooms,
      trip_type: "ROUND_TRIP",
    },
    scenario: {
      travelers: null,
      rooms: null,
      budget_limit: null,
      priority,
    },
    selected_option_ids: [],
    snapshot: {
      best_trip_option_id: `${id}-best`,
      estimated_trip_total: total,
      flight_total: total,
      hotel_total: total,
      fit_label: fit,
      currency: "INR",
      route_summary: "HYD -> GOI",
      leg_count: 1,
      stay_count: 1,
    },
    created_at: "2026-08-25T10:00:00Z",
    updated_at: "2026-08-25T10:00:00Z",
  };
}

describe("decisionAccelerator", () => {
  it("ranks lowest cost deterministically with id tie-break", () => {
    const left = buildScenario("a", "Alpha", 50000, "BALANCED", "BALANCED");
    const right = buildScenario("b", "Alpha", 50000, "BALANCED", "BALANCED");

    const ranked = rankScenariosByPreset([right, left], "LOWEST_COST");
    expect(ranked.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("prefers comfort fit for comfort preset", () => {
    const value = buildScenario("v", "Value", 47000, "VALUE", "LOWEST_COST");
    const comfort = buildScenario("c", "Comfort", 58000, "COMFORT", "COMFORT");

    const ranked = rankScenariosByPreset([value, comfort], "COMFORT");
    expect(ranked[0].id).toBe("c");
  });

  it("omits best value preset when no VALUE fit signal exists", () => {
    const presets = availablePresets([
      buildScenario("1", "A", 50000, "BALANCED", "BALANCED"),
      buildScenario("2", "B", 52000, "COMFORT", "COMFORT"),
    ]);

    expect(presets.some((item) => item.id === "BEST_VALUE")).toBe(false);
  });

  it("includes value preset when canonical VALUE signal exists", () => {
    const presets = availablePresets([
      buildScenario("1", "A", 50000, "VALUE", "LOWEST_COST"),
      buildScenario("2", "B", 52000, "BALANCED", "BALANCED"),
    ]);

    expect(presets.some((item) => item.id === "BEST_VALUE")).toBe(true);
  });

  it("builds safe what-changed lines without percentage when baseline total is zero", () => {
    const baseline = buildScenario("b", "Base", 0, "BALANCED", "BALANCED", 4, 2);
    const candidate = buildScenario("c", "Candidate", 10000, "COMFORT", "COMFORT", 2, 1);
    candidate.scenario.budget_limit = 30000;

    const lines = buildWhatChangedLines(candidate, baseline);

    expect(lines.some((line) => line.includes("%"))).toBe(false);
    expect(lines.some((line) => line.includes("more than your baseline"))).toBe(true);
    expect(lines.some((line) => line.includes("travelers fewer"))).toBe(true);
  });
});
