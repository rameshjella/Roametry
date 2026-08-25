import {
  DecisionWorkspaceRepositoryError,
  type DecisionWorkspaceRepository,
} from "./scenarioRepository";
import {
  normalizeScenarioName,
  sanitizeSavedScenarios,
  validateScenarioInput,
  validateScenarioName,
} from "./scenarioValidation";
import {
  DECISION_WORKSPACE_SCHEMA_VERSION,
  type SaveScenarioInput,
  type SavedScenarioDefinition,
  type UpdateScenarioInput,
} from "./types";

const STORAGE_KEY = "roametry.saved_scenarios.v1";

export class LocalDecisionWorkspaceRepository
  implements DecisionWorkspaceRepository
{
  constructor(private readonly storage: Storage | null) {}

  list(): SavedScenarioDefinition[] {
    const records = this._readAll();
    return [...records].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  get(id: string): SavedScenarioDefinition | null {
    return this._readAll().find((item) => item.id === id) ?? null;
  }

  save(input: SaveScenarioInput): SavedScenarioDefinition {
    const validated = validateScenarioInput(input);
    const records = this._readAll();

    if (records.some((item) => item.name.toLowerCase() === validated.name.toLowerCase())) {
      throw new DecisionWorkspaceRepositoryError(
        "A scenario with this name already exists."
      );
    }

    const now = new Date().toISOString();
    const created: SavedScenarioDefinition = {
      id: buildScenarioId(),
      schema_version: DECISION_WORKSPACE_SCHEMA_VERSION,
      name: validated.name,
      journey_kind: validated.journey_kind,
      ...(validated.journey_kind === "SINGLE_TRIP"
        ? { base_request: validated.base_request }
        : { multi_city_request: validated.multi_city_request }),
      scenario: validated.scenario,
      selected_option_ids: validated.selected_option_ids,
      snapshot: validated.snapshot,
      ...(validated.preferences ? { preferences: validated.preferences } : {}),
      created_at: now,
      updated_at: now,
    };

    this._writeAll([created, ...records]);
    return created;
  }

  update(id: string, input: UpdateScenarioInput): SavedScenarioDefinition {
    const records = this._readAll();
    const index = records.findIndex((item) => item.id === id);
    if (index < 0) {
      throw new DecisionWorkspaceRepositoryError("Saved scenario not found.");
    }

    const current = records[index];
    const nextName = input.name !== undefined ? normalizeScenarioName(input.name) : current.name;

    validateScenarioName(nextName);
    if (
      records.some(
        (item, recordIndex) =>
          recordIndex !== index && item.name.toLowerCase() === nextName.toLowerCase()
      )
    ) {
      throw new DecisionWorkspaceRepositoryError(
        "A scenario with this name already exists."
      );
    }

    let requestPatch: Partial<SavedScenarioDefinition> = {};
    if (current.journey_kind === "SINGLE_TRIP" && input.base_request) {
      requestPatch = { base_request: input.base_request };
    }
    if (current.journey_kind === "MULTI_CITY" && input.multi_city_request) {
      requestPatch = { multi_city_request: input.multi_city_request };
    }

    const updated: SavedScenarioDefinition = {
      ...current,
      ...requestPatch,
      ...(input.scenario ? { scenario: input.scenario } : {}),
      ...(input.selected_option_ids ? { selected_option_ids: input.selected_option_ids } : {}),
      ...(input.snapshot ? { snapshot: input.snapshot } : {}),
      ...(input.preferences ? { preferences: input.preferences } : {}),
      name: nextName,
      schema_version: DECISION_WORKSPACE_SCHEMA_VERSION,
      updated_at: new Date().toISOString(),
    };

    records[index] = updated;
    this._writeAll(records);
    return updated;
  }

  rename(id: string, name: string): SavedScenarioDefinition {
    return this.update(id, { name });
  }

  delete(id: string): void {
    const records = this._readAll();
    const next = records.filter((item) => item.id !== id);
    if (next.length === records.length) {
      throw new DecisionWorkspaceRepositoryError("Saved scenario not found.");
    }
    this._writeAll(next);
  }

  private _readAll(): SavedScenarioDefinition[] {
    if (!this.storage) {
      return [];
    }

    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw) as unknown;
      return sanitizeSavedScenarios(parsed);
    } catch {
      throw new DecisionWorkspaceRepositoryError(
        "Saved scenarios are unavailable due to local storage data issues."
      );
    }
  }

  private _writeAll(records: SavedScenarioDefinition[]): void {
    if (!this.storage) {
      throw new DecisionWorkspaceRepositoryError(
        "Local storage is not available in this environment."
      );
    }

    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      throw new DecisionWorkspaceRepositoryError(
        "Unable to persist scenario to local storage."
      );
    }
  }
}

function buildScenarioId(): string {
  return `scenario_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

