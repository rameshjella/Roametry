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
    },
  };
}

describe("LocalDecisionWorkspaceRepository", () => {
  it("saves and lists scenarios", () => {
    const repo = new LocalDecisionWorkspaceRepository(createMemoryStorage());

    const saved = repo.save(baseInput("Goa - Balanced"));

    expect(saved.name).toBe("Goa - Balanced");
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
});

