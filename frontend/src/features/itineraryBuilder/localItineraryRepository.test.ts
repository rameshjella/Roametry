import { describe, expect, it } from "vitest";

import { LocalItineraryRepository } from "./localItineraryRepository";
import type { SavedItineraryDefinition } from "./types";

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

function sampleItinerary(id: string, scenarioId: string): SavedItineraryDefinition {
  return {
    id,
    schema_version: 2,
    scenario_id: scenarioId,
    journey_kind: "SINGLE_TRIP",
    trip_name: "Goa Family Plan",
    origin: "HYD",
    destinations: ["GOI"],
    start_date: "2026-12-10",
    end_date: "2026-12-13",
    travelers: 2,
    rooms: 1,
    trip_type: "ROUND_TRIP",
    selected_plan_id: "TRIP-1",
    decision_signal: "Best Balance",
    decision_summary: "Best Balance. Meets active must-have constraints.",
    transportation_summary: "IndiGo 6E 123 | 2h 10m | 0 stop(s)",
    accommodation_summary: "Azure Coast Retreat | Goa | 2026-12-10 to 2026-12-13",
    status: "CHOSEN",
    days: [
      {
        day_number: 1,
        date: "2026-12-10",
        title: "Arrival",
        location: "Goa",
        events: [
          {
            id: "d1-arrival-flight",
            kind: "CONFIRMED",
            title: "Selected transportation",
            detail: "Arrival flight available in canonical payload.",
          },
        ],
      },
    ],
    created_at: "2026-08-25T10:00:00Z",
    updated_at: "2026-08-25T10:00:00Z",
  };
}

describe("LocalItineraryRepository", () => {
  it("saves and loads itinerary records", () => {
    const repo = new LocalItineraryRepository(createMemoryStorage());
    const saved = repo.save(sampleItinerary("it-1", "scenario-1"));

    expect(saved.id).toBe("it-1");
    expect(repo.list()).toHaveLength(1);
    expect(repo.get("it-1")?.trip_name).toBe("Goa Family Plan");
  });

  it("finds itinerary by scenario id", () => {
    const repo = new LocalItineraryRepository(createMemoryStorage());
    repo.save(sampleItinerary("it-1", "scenario-1"));

    expect(repo.findByScenarioId("scenario-1")?.id).toBe("it-1");
  });

  it("updates trip status", () => {
    const repo = new LocalItineraryRepository(createMemoryStorage());
    repo.save(sampleItinerary("it-1", "scenario-1"));

    const updated = repo.updateStatus("it-1", "READY");
    expect(updated.status).toBe("READY");
  });

  it("deletes itinerary records", () => {
    const repo = new LocalItineraryRepository(createMemoryStorage());
    repo.save(sampleItinerary("it-1", "scenario-1"));

    repo.delete("it-1");
    expect(repo.list()).toHaveLength(0);
  });

  it("filters invalid local storage payloads safely", () => {
    const storage = createMemoryStorage();
    storage.setItem("roametry.saved_itineraries.v1", JSON.stringify([{"bad": true}]));
    const repo = new LocalItineraryRepository(storage);

    expect(repo.list()).toHaveLength(0);
  });

  it("migrates legacy day items into structured timeline events", () => {
    const storage = createMemoryStorage();
    storage.setItem(
      "roametry.saved_itineraries.v1",
      JSON.stringify([
        {
          ...sampleItinerary("it-legacy", "scenario-legacy"),
          schema_version: 1,
          days: [
            {
              day_number: 1,
              date: "2026-12-10",
              title: "Arrival",
              items: [
                "Arrival flight: HYD to GOI",
                "No scheduled travel or stay transitions captured for this day.",
              ],
            },
          ],
        },
      ])
    );

    const repo = new LocalItineraryRepository(storage);
    const migrated = repo.list();

    expect(migrated).toHaveLength(1);
    expect(migrated[0].days[0].events).toHaveLength(2);
    expect(migrated[0].days[0].events[0].kind).toBe("CONFIRMED");
    expect(migrated[0].days[0].events[1].kind).toBe("PLACEHOLDER");
  });
});

