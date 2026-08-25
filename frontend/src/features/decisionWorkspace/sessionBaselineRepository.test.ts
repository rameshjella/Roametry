import { describe, expect, it } from "vitest";

import {
  SessionBaselineRepository,
  buildBaselineComparisonKey,
} from "./sessionBaselineRepository";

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

describe("SessionBaselineRepository", () => {
  it("persists and retrieves baseline ids by comparison key", () => {
    const storage = createMemoryStorage();
    const repo = new SessionBaselineRepository(storage);
    const key = buildBaselineComparisonKey(["b", "a"]);

    repo.setBaselineId(key, "scenario_1");

    expect(repo.getBaselineId(key)).toBe("scenario_1");
    expect(buildBaselineComparisonKey(["a", "b"])).toBe(key);
  });

  it("clears stored baseline deterministically", () => {
    const storage = createMemoryStorage();
    const repo = new SessionBaselineRepository(storage);
    const key = buildBaselineComparisonKey(["a", "b"]);
    repo.setBaselineId(key, "scenario_1");

    repo.clearBaselineId(key);

    expect(repo.getBaselineId(key)).toBeNull();
  });

  it("safely handles malformed session state", () => {
    const storage = createMemoryStorage();
    storage.setItem("roametry.decision_workspace.baseline_session.v1", "{broken-json");
    const repo = new SessionBaselineRepository(storage);
    const key = buildBaselineComparisonKey(["a", "b"]);

    expect(repo.getBaselineId(key)).toBeNull();
    expect(storage.getItem("roametry.decision_workspace.baseline_session.v1")).toBeNull();
  });
});

