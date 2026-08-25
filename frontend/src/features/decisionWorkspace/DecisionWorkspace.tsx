import { useMemo, useState } from "react";

import { ScenarioComparison } from "./ScenarioComparison";
import { SavedScenarioCard } from "./SavedScenarioCard";
import type { SavedScenarioDefinition } from "./types";

const MAX_SAVED_COMPARE = 3;

export function DecisionWorkspace({
  scenarios,
  activeScenarioId,
  modified,
  onPlanFirst,
  onRestore,
  onRename,
  onDelete,
}: {
  scenarios: SavedScenarioDefinition[];
  activeScenarioId: string | null;
  modified: boolean;
  onPlanFirst: () => void;
  onRestore: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const selectedScenarios = useMemo(
    () => scenarios.filter((item) => selectedIds.includes(item.id)),
    [scenarios, selectedIds]
  );

  const onToggleSelect = (id: string) => {
    setMessage("");
    setSelectedIds((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }
      if (current.length >= MAX_SAVED_COMPARE) {
        setMessage("You can compare up to 3 saved scenarios.");
        return current;
      }
      return [...current, id];
    });
  };

  return (
    <section className="surface-card" aria-labelledby="decision-workspace-title">
      <h2 id="decision-workspace-title">Decision Workspace</h2>
      <p className="section-intro">
        Save travel decision contexts, restore them, and compare the trade-offs before
        deciding.
      </p>

      {activeScenarioId ? (
        <p className="status-note" role="status">
          {modified
            ? "Current scenario is modified. Save as new or update intentionally."
            : "Current scenario matches a saved decision."}
        </p>
      ) : null}

      {scenarios.length === 0 ? (
        <section className="result-card" role="status">
          <h3>Keep your travel decisions together</h3>
          <p>
            Save a plan, experiment with different budgets and priorities, and come
            back when you are ready to decide.
          </p>
          <button type="button" className="secondary-button" onClick={onPlanFirst}>
            Plan your first trip
          </button>
        </section>
      ) : null}

      {scenarios.length > 0 ? (
        <>
          <p className="status-note">Saved scenarios: {scenarios.length}</p>
          <p className="status-note">Selected for compare: {selectedIds.length} / 3</p>
          {message ? <p className="field-error" role="status">{message}</p> : null}
          <div className="trip-results" role="list" aria-label="Saved scenarios">
            {scenarios.map((scenario) => (
              <SavedScenarioCard
                key={scenario.id}
                scenario={scenario}
                selected={selectedIds.includes(scenario.id)}
                onToggleSelect={onToggleSelect}
                onRestore={onRestore}
                onRename={onRename}
                onDelete={onDelete}
              />
            ))}
          </div>

          <ScenarioComparison scenarios={selectedScenarios} />
        </>
      ) : null}
    </section>
  );
}

