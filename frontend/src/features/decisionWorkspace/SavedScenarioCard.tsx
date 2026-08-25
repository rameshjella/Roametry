import { useState } from "react";

import type { SavedScenarioDefinition } from "./types";

type Props = {
  scenario: SavedScenarioDefinition;
  selected: boolean;
  isActive: boolean;
  isModified: boolean;
  onToggleSelect: (id: string) => void;
  onRestore: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
};

export function SavedScenarioCard({
  scenario,
  selected,
  isActive,
  isModified,
  onToggleSelect,
  onRestore,
  onRename,
  onDelete,
}: Props) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [name, setName] = useState(scenario.name);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const totalText =
    scenario.snapshot.estimated_trip_total !== null
      ? `INR ${Math.round(scenario.snapshot.estimated_trip_total).toLocaleString()}`
      : "Not available";

  return (
    <article className="result-card trip-option-card" data-scenario-id={scenario.id}>
      <div className="trip-option-header">
        <h3>{scenario.name}</h3>
        <p className="status-note">Updated {formatDate(scenario.updated_at)}</p>
      </div>

      <p>
        {scenario.base_request.origin} → {scenario.base_request.destination}
      </p>
      <p>
        {scenario.base_request.departure_date} to {scenario.base_request.return_date}
      </p>
      <p>
        {scenario.base_request.travelers} travelers • {scenario.base_request.rooms} rooms
      </p>
      <p>
        Estimated total: {totalText}
      </p>
      <p>
        Priority: {formatPriority(scenario.scenario.priority)} • Fit: {scenario.snapshot.fit_label ?? "N/A"}
      </p>
      <p>
        Budget: {scenario.scenario.budget_limit !== null ? `INR ${Math.round(scenario.scenario.budget_limit).toLocaleString()}` : "No budget limit"}
      </p>

      <div className="trip-option-actions">
        <button type="button" className="secondary-button" onClick={() => onRestore(scenario.id)}>
          Restore
        </button>
        <button
          type="button"
          className="secondary-button"
          aria-pressed={selected}
          onClick={() => onToggleSelect(scenario.id)}
        >
          {selected ? "Selected" : "Compare"}
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            setRenameOpen((value) => !value);
            setConfirmDelete(false);
          }}
        >
          Rename
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            setConfirmDelete((value) => !value);
            setRenameOpen(false);
          }}
        >
          Delete
        </button>
      </div>

      {(isActive || isModified) ? (
        <p className="source-badge" role="status">
          {isModified ? "Current: modified" : "Current: matches saved"}
        </p>
      ) : null}

      {renameOpen ? (
        <form
          className="scenario-inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            onRename(scenario.id, name);
            setRenameOpen(false);
          }}
        >
          <label htmlFor={`rename-${scenario.id}`}>New name</label>
          <input
            id={`rename-${scenario.id}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
          />
          <div className="trip-option-actions">
            <button type="submit" className="secondary-button">Apply</button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setName(scenario.name);
                setRenameOpen(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {confirmDelete ? (
        <div className="scenario-inline-form" role="group" aria-label="Delete confirmation">
          <p>Delete this scenario?</p>
          <div className="trip-option-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => onDelete(scenario.id)}
            >
              Confirm delete
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatPriority(priority: string): string {
  if (priority === "LOWEST_COST") {
    return "Lowest Cost";
  }
  if (priority === "COMFORT") {
    return "Comfort";
  }
  return "Balanced";
}
