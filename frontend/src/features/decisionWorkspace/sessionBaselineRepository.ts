const STORAGE_KEY = "roametry.decision_workspace.baseline_session.v1";

type BaselineMap = Record<string, string>;

export interface DecisionWorkspaceBaselineSessionRepository {
  getBaselineId(comparisonKey: string): string | null;
  setBaselineId(comparisonKey: string, baselineId: string): void;
  clearBaselineId(comparisonKey: string): void;
}

export class SessionBaselineRepository
  implements DecisionWorkspaceBaselineSessionRepository
{
  private readonly memoryStore = new Map<string, string>();

  constructor(private readonly storage: Storage | null) {}

  getBaselineId(comparisonKey: string): string | null {
    if (!comparisonKey) {
      return null;
    }

    if (!this.storage) {
      return this.memoryStore.get(comparisonKey) ?? null;
    }

    const records = this.readAll();
    const value = records[comparisonKey];
    return typeof value === "string" && value.length > 0 ? value : null;
  }

  setBaselineId(comparisonKey: string, baselineId: string): void {
    if (!comparisonKey || !baselineId) {
      return;
    }

    if (!this.storage) {
      this.memoryStore.set(comparisonKey, baselineId);
      return;
    }

    const records = this.readAll();
    records[comparisonKey] = baselineId;
    this.writeAll(records);
  }

  clearBaselineId(comparisonKey: string): void {
    if (!comparisonKey) {
      return;
    }

    if (!this.storage) {
      this.memoryStore.delete(comparisonKey);
      return;
    }

    const records = this.readAll();
    if (!(comparisonKey in records)) {
      return;
    }

    delete records[comparisonKey];
    this.writeAll(records);
  }

  private readAll(): BaselineMap {
    if (!this.storage) {
      return {};
    }

    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) {
        return {};
      }

      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        this.storage.removeItem(STORAGE_KEY);
        return {};
      }

      const result: BaselineMap = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof key === "string" && typeof value === "string" && value.length > 0) {
          result[key] = value;
        }
      }

      return result;
    } catch {
      this.storage.removeItem(STORAGE_KEY);
      return {};
    }
  }

  private writeAll(records: BaselineMap): void {
    if (!this.storage) {
      return;
    }

    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore write failures and keep behavior deterministic in-memory for this render path.
    }
  }
}

export function buildBaselineComparisonKey(scenarioIds: string[]): string {
  return `saved_compare:${[...scenarioIds].sort().join("|")}`;
}
