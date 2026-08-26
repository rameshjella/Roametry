import type { SavedItineraryDefinition } from "./types";

const STORAGE_KEY = "roametry.saved_itineraries.v1";

export class ItineraryRepositoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ItineraryRepositoryError";
  }
}

export class LocalItineraryRepository {
  constructor(private readonly storage: Storage | null) {}

  list(): SavedItineraryDefinition[] {
    return this.readAll().sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  get(id: string): SavedItineraryDefinition | null {
    return this.readAll().find((item) => item.id === id) ?? null;
  }

  findByScenarioId(scenarioId: string): SavedItineraryDefinition | null {
    return this.readAll().find((item) => item.scenario_id === scenarioId) ?? null;
  }

  save(input: SavedItineraryDefinition): SavedItineraryDefinition {
    const records = this.readAll().filter((item) => item.id !== input.id);
    this.writeAll([input, ...records]);
    return input;
  }

  updateStatus(id: string, status: SavedItineraryDefinition["status"]): SavedItineraryDefinition {
    const records = this.readAll();
    const index = records.findIndex((item) => item.id === id);
    if (index < 0) {
      throw new ItineraryRepositoryError("Saved itinerary not found.");
    }

    const updated: SavedItineraryDefinition = {
      ...records[index],
      status,
      updated_at: new Date().toISOString(),
    };
    records[index] = updated;
    this.writeAll(records);
    return updated;
  }

  delete(id: string): void {
    const records = this.readAll();
    const next = records.filter((item) => item.id !== id);
    if (next.length === records.length) {
      throw new ItineraryRepositoryError("Saved itinerary not found.");
    }
    this.writeAll(next);
  }

  private readAll(): SavedItineraryDefinition[] {
    if (!this.storage) {
      return [];
    }

    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter(isSavedItineraryDefinition);
    } catch {
      throw new ItineraryRepositoryError(
        "Saved itineraries are unavailable due to local storage data issues."
      );
    }
  }

  private writeAll(records: SavedItineraryDefinition[]): void {
    if (!this.storage) {
      throw new ItineraryRepositoryError(
        "Local storage is not available in this environment."
      );
    }

    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      throw new ItineraryRepositoryError("Unable to persist itinerary to local storage.");
    }
  }
}

function isSavedItineraryDefinition(value: unknown): value is SavedItineraryDefinition {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.schema_version === "number" &&
    typeof candidate.scenario_id === "string" &&
    (candidate.journey_kind === "SINGLE_TRIP" || candidate.journey_kind === "MULTI_CITY") &&
    typeof candidate.trip_name === "string" &&
    typeof candidate.origin === "string" &&
    Array.isArray(candidate.destinations) &&
    candidate.destinations.every((item) => typeof item === "string") &&
    typeof candidate.start_date === "string" &&
    typeof candidate.end_date === "string" &&
    typeof candidate.travelers === "number" &&
    typeof candidate.rooms === "number" &&
    (candidate.trip_type === "ROUND_TRIP" || candidate.trip_type === "ONE_WAY") &&
    typeof candidate.selected_plan_id === "string" &&
    typeof candidate.decision_signal === "string" &&
    typeof candidate.decision_summary === "string" &&
    typeof candidate.transportation_summary === "string" &&
    typeof candidate.accommodation_summary === "string" &&
    (candidate.status === "PLANNING" ||
      candidate.status === "CHOSEN" ||
      candidate.status === "BUILDING" ||
      candidate.status === "READY") &&
    Array.isArray(candidate.days) &&
    candidate.days.every(isItineraryDay) &&
    typeof candidate.created_at === "string" &&
    typeof candidate.updated_at === "string"
  );
}

function isItineraryDay(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.day_number === "number" &&
    typeof candidate.date === "string" &&
    typeof candidate.title === "string" &&
    Array.isArray(candidate.items) &&
    candidate.items.every((item) => typeof item === "string")
  );
}

