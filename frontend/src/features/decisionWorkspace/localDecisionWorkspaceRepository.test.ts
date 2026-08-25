import { describe, expect, it } from "vitest";

import { LocalDecisionWorkspaceRepository } from "./localDecisionWorkspaceRepository";

function createMemoryStorage(): Storage {
  const data = new Map<string, string>();

  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

function baseInput(name: string) {
  return {
    name,
    journey_kind: "SINGLE_TRIP" as const,
    base_request: {
      origin: "HYD",
      destination: "GOI",
      departure_date: "2026-12-10",
      return_date: "2026-12-13",
      travelers: 2,
      rooms: 1,
      trip_type: "ROUND_TRIP" as const,
    },
    scenario: {
      travelers: null,
      rooms: null,
      budget_limit: null,
      priority: "BALANCED" as const,
    },
    selected_option_ids: [],
    snapshot: {
      best_trip_option_id: null,
      estimated_trip_total: null,
      flight_total: null,
      hotel_total: null,
      fit_label: null,
      currency: "INR",
      route_summary: "HYD -> GOI",
      leg_count: 1,
      stay_count: 1,
    },
  };
}

describe("LocalDecisionWorkspaceRepository", () => {
  it("saves and lists scenarios", () => {
    const repo = new LocalDecisionWorkspaceRepository(createMemoryStorage());

    const saved = repo.save(baseInput("Goa - Balanced"));

    expect(saved.name).toBe("Goa - Balanced");
    expect(saved.schema_version).toBe(2);
    expect(saved.journey_kind).toBe("SINGLE_TRIP");
    expect(repo.list().length).toBe(1);
  });

  it("rejects duplicate names", () => {
    const repo = new LocalDecisionWorkspaceRepository(createMemoryStorage());
    repo.save(baseInput("Goa - Balanced"));

    expect(() => repo.save(baseInput("goa - balanced"))).toThrow(/already exists/i);
  });

  it("updates, renames, and deletes scenarios", () => {
    const repo = new LocalDecisionWorkspaceRepository(createMemoryStorage());
    const saved = repo.save(baseInput("Goa - Balanced"));

    const renamed = repo.rename(saved.id, "Goa - Comfort");
    expect(renamed.name).toBe("Goa - Comfort");

    const updated = repo.update(saved.id, {
      scenario: {
        travelers: 3,
        rooms: 2,
        budget_limit: 70000,
        priority: "COMFORT",
      },
    });
    expect(updated.scenario.priority).toBe("COMFORT");

    repo.delete(saved.id);
    expect(repo.list()).toHaveLength(0);
  });

  it("handles malformed persisted payload", () => {
    const storage = createMemoryStorage();
    storage.setItem("roametry.saved_scenarios.v1", "{not-json");
    const repo = new LocalDecisionWorkspaceRepository(storage);

    expect(() => repo.list()).toThrow(/data issues/i);
  });

  it("migrates legacy v1 saved scenarios without dropping them", () => {
    const storage = createMemoryStorage();
    storage.setItem(
      "roametry.saved_scenarios.v1",
      JSON.stringify([
        {
          id: "legacy-1",
          schema_version: 1,
          name: "Legacy Goa",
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
            best_trip_option_id: null,
            estimated_trip_total: null,
            flight_total: null,
            hotel_total: null,
            fit_label: null,
            currency: "INR",
          },
          created_at: "2026-08-25T10:00:00Z",
          updated_at: "2026-08-25T10:00:00Z",
        },
      ])
    );

    const repo = new LocalDecisionWorkspaceRepository(storage);
    const migrated = repo.list();

    expect(migrated).toHaveLength(1);
    expect(migrated[0].journey_kind).toBe("SINGLE_TRIP");
    expect(migrated[0].schema_version).toBe(2);
  });
});

