import { useState } from "react";

import {
  scenarioDateRangeLabel,
  scenarioRouteSummary,
  scenarioRooms,
  scenarioTravelers,
  type SavedScenarioDefinition,
} from "./types";
import { hasActivePreferences } from "../tripPreferences/preferenceProfile";
import { summarizePreferences } from "../tripPreferences/preferenceSummary";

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

  const journeyTypeLabel =
    scenario.journey_kind === "MULTI_CITY" ? "Multi-city" : "Single-trip";
  const nights = singleTripNights(scenario);
  const journeySummary =
    scenario.journey_kind === "MULTI_CITY"
      ? `${scenario.snapshot.leg_count ?? 0} legs | ${scenario.snapshot.stay_count ?? 0} stays`
      : `Flight + Hotel | ${nights} night${nights === 1 ? "" : "s"}`;
  const selectedCountText =
    scenario.selected_option_ids.length > 0
      ? `${scenario.selected_option_ids.length} option${
          scenario.selected_option_ids.length === 1 ? "" : "s"
        } captured`
      : "No explicit option selection captured";
  const recommendationText =
    scenario.snapshot.best_trip_option_id !== null
      ? scenario.snapshot.best_trip_option_id
      : "Not available";
  const compareContext = selected
    ? "In current compare set"
    : "Not in compare set";
  const preferencesActive =
    scenario.preferences !== undefined && hasActivePreferences(scenario.preferences);
  const preferenceSummary =
    scenario.preferences !== undefined
      ? summarizePreferences(scenario.preferences)
      : null;

  return (
    <article
      className={`result-card trip-option-card ${selected ? "trip-option-card-selected" : ""}`}
      data-scenario-id={scenario.id}
    >
      <div className="trip-option-header">
        <h3>{scenario.name}</h3>
        <p className="status-note">Updated {formatDate(scenario.updated_at)}</p>
      </div>

      <p className="source-badge" aria-label={`Journey type: ${journeyTypeLabel}`}>
        {journeyTypeLabel}
      </p>

      <p><strong>Where:</strong> {scenarioRouteSummary(scenario)}</p>
      {scenarioDateRangeLabel(scenario) ? <p><strong>When:</strong> {scenarioDateRangeLabel(scenario)}</p> : null}
      <p><strong>Trip setup:</strong> {scenarioTravelers(scenario)} travelers • {scenarioRooms(scenario)} rooms</p>
      <p><strong>Structure:</strong> {journeySummary}</p>
      <p><strong>What you chose:</strong> {selectedCountText}</p>
      <p><strong>Current recommendation:</strong> {recommendationText}</p>
      <p><strong>Estimated total:</strong> {totalText}</p>
      <p><strong>Why this version:</strong> {formatPriority(scenario.scenario.priority)} priority • Fit {scenario.snapshot.fit_label ?? "N/A"}</p>
      <p><strong>Budget context:</strong> {scenario.scenario.budget_limit !== null ? `INR ${Math.round(scenario.scenario.budget_limit).toLocaleString()}` : "No budget limit"}</p>
      {preferencesActive && preferenceSummary ? (
        <p>
          <strong>Based on what you told us:</strong>{" "}
          {preferenceSummary.prefer.slice(0, 2).join(", ") || "personalized preferences are active"}
        </p>
      ) : null}
      <p className="status-note"><strong>Compared with:</strong> {compareContext}</p>

      <div className="trip-option-actions">
        <button type="button" className="primary-button" onClick={() => onRestore(scenario.id)}>
          Restore and continue
        </button>
        <button
          type="button"
          className="secondary-button"
          aria-pressed={selected}
          onClick={() => onToggleSelect(scenario.id)}
        >
          {selected ? "In compare" : "Add to compare"}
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
          <p>Delete this saved decision? This action cannot be undone.</p>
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

function singleTripNights(scenario: SavedScenarioDefinition): number {
  if (scenario.journey_kind !== "SINGLE_TRIP") {
    return 0;
  }

  const start = Date.parse(scenario.base_request.departure_date);
  const end = Date.parse(scenario.base_request.return_date);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return 0;
  }

  return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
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
  if (priority === "BEST_VALUE") {
    return "Best Value";
  }
  return "Balanced";
}
