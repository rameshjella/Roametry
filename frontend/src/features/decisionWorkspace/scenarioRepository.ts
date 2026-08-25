import type {
  SaveScenarioInput,
  SavedScenarioDefinition,
  UpdateScenarioInput,
} from "./types";

export class DecisionWorkspaceRepositoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DecisionWorkspaceRepositoryError";
  }
}

export interface DecisionWorkspaceRepository {
  list(): SavedScenarioDefinition[];
  get(id: string): SavedScenarioDefinition | null;
  save(input: SaveScenarioInput): SavedScenarioDefinition;
  update(id: string, input: UpdateScenarioInput): SavedScenarioDefinition;
  rename(id: string, name: string): SavedScenarioDefinition;
  delete(id: string): void;
}

