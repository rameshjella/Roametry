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
      return parsed
        .map((item) => sanitizeItinerary(item))
        .filter((item): item is SavedItineraryDefinition => item !== null);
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
    (candidate.trip_brief === undefined || isTripBriefArtifact(candidate.trip_brief)) &&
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

function isTripBriefArtifact(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.title === "string" &&
    (candidate.journey_kind === "SINGLE_TRIP" || candidate.journey_kind === "MULTI_CITY") &&
    typeof candidate.route === "string" &&
    typeof candidate.start_date === "string" &&
    typeof candidate.end_date === "string" &&
    typeof candidate.travelers === "number" &&
    typeof candidate.rooms === "number" &&
    (candidate.trip_type === "ROUND_TRIP" || candidate.trip_type === "ONE_WAY") &&
    typeof candidate.selected_transportation === "string" &&
    typeof candidate.accommodation === "string" &&
    typeof candidate.decision_summary === "string" &&
    isTripBriefPreferenceSummary(candidate.preference_summary) &&
    isTripBriefBaseline(candidate.baseline) &&
    Array.isArray(candidate.tradeoffs) &&
    candidate.tradeoffs.every((item) => typeof item === "string") &&
    Array.isArray(candidate.caveats) &&
    candidate.caveats.every((item) => typeof item === "string") &&
    Array.isArray(candidate.provenance_notes) &&
    candidate.provenance_notes.every((item) => typeof item === "string") &&
    Array.isArray(candidate.days) &&
    candidate.days.every(isTripBriefDay)
  );
}

function isTripBriefPreferenceSummary(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.headline === "string" &&
    Array.isArray(candidate.details) &&
    candidate.details.every((item) => typeof item === "string") &&
    Array.isArray(candidate.matched) &&
    candidate.matched.every((item) => typeof item === "string") &&
    Array.isArray(candidate.unmet) &&
    candidate.unmet.every((item) => typeof item === "string") &&
    Array.isArray(candidate.penalties) &&
    candidate.penalties.every((item) => typeof item === "string")
  );
}

function isTripBriefBaseline(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.source_label === null || typeof candidate.source_label === "string") &&
    typeof candidate.summary === "string" &&
    Array.isArray(candidate.details) &&
    candidate.details.every((item) => typeof item === "string")
  );
}

function isTripBriefDay(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.day_number === "number" &&
    typeof candidate.date === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.location === "string" &&
    Array.isArray(candidate.events) &&
    candidate.events.every(isTripBriefDayEvent)
  );
}

function isTripBriefDayEvent(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.kind === "CONFIRMED" ||
      candidate.kind === "USER_PROVIDED" ||
      candidate.kind === "PLACEHOLDER" ||
      candidate.kind === "UNAVAILABLE") &&
    typeof candidate.title === "string" &&
    typeof candidate.detail === "string"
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
    typeof candidate.location === "string" &&
    Array.isArray(candidate.events) &&
    candidate.events.every(isItineraryEvent)
  );
}

function isItineraryEvent(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    (candidate.kind === "CONFIRMED" ||
      candidate.kind === "USER_PROVIDED" ||
      candidate.kind === "PLACEHOLDER" ||
      candidate.kind === "UNAVAILABLE") &&
    typeof candidate.title === "string" &&
    typeof candidate.detail === "string"
  );
}

function sanitizeItinerary(value: unknown): SavedItineraryDefinition | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Record<string, unknown>;
  if (!Array.isArray(candidate.days)) {
    return null;
  }

  const normalizedDays = candidate.days
    .map((day, index) => sanitizeDay(day, index + 1))
    .filter((day): day is SavedItineraryDefinition["days"][number] => day !== null);

  const normalized: Record<string, unknown> = {
    ...candidate,
    days: normalizedDays,
  };

  if (candidate.trip_brief !== undefined) {
    if (isTripBriefArtifact(candidate.trip_brief)) {
      normalized.trip_brief = candidate.trip_brief;
    } else {
      normalized.trip_brief = undefined;
    }
  }

  return isSavedItineraryDefinition(normalized) ? (normalized as SavedItineraryDefinition) : null;
}

function sanitizeDay(value: unknown, fallbackDayNumber: number): SavedItineraryDefinition["days"][number] | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Record<string, unknown>;

  if (isItineraryDay(candidate)) {
    return candidate;
  }

  if (
    typeof candidate.day_number === "number" &&
    typeof candidate.date === "string" &&
    typeof candidate.title === "string" &&
    Array.isArray(candidate.items) &&
    candidate.items.every((item) => typeof item === "string")
  ) {
    const events = candidate.items.map((item, index) => ({
      id: `d${candidate.day_number}-legacy-${index + 1}`,
      kind:
        item.includes("No ") || item.includes("only when available")
          ? ("PLACEHOLDER" as const)
          : ("CONFIRMED" as const),
      title: "Legacy timeline item",
      detail: item,
    }));

    return {
      day_number: candidate.day_number,
      date: candidate.date,
      title: candidate.title,
      location: "Location not yet confirmed",
      events,
    };
  }

  if (
    typeof candidate.date === "string" &&
    typeof candidate.title === "string" &&
    Array.isArray(candidate.events) &&
    candidate.events.every(isItineraryEvent)
  ) {
    return {
      day_number:
        typeof candidate.day_number === "number"
          ? candidate.day_number
          : fallbackDayNumber,
      date: candidate.date,
      title: candidate.title,
      location:
        typeof candidate.location === "string"
          ? candidate.location
          : "Location not yet confirmed",
      events: candidate.events,
    };
  }

  return null;
}

