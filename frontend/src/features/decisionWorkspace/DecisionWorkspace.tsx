import { useEffect, useMemo, useState } from "react";

import { ScenarioComparison } from "./ScenarioComparison";
import { SavedScenarioCard } from "./SavedScenarioCard";
import { SessionBaselineRepository } from "./sessionBaselineRepository";
import {
  scenarioDestinationLabel,
  scenarioRouteSummary,
  scenarioTripType,
  type JourneyKind,
  type SavedScenarioDefinition,
} from "./types";

const MAX_SAVED_COMPARE = 3;

type GroupMode = "NONE" | "DESTINATION" | "PRIORITY" | "JOURNEY_TYPE";
type SortMode =
  | "UPDATED_DESC"
  | "CREATED_DESC"
  | "TOTAL_ASC"
  | "TOTAL_DESC"
  | "NAME_ASC";

export function DecisionWorkspace({
  scenarios,
  allowedJourneyKinds,
  activeScenarioId,
  modified,
  onPlanFirst,
  onRestore,
  onRename,
  onDelete,
}: {
  scenarios: SavedScenarioDefinition[];
  allowedJourneyKinds?: JourneyKind[];
  activeScenarioId: string | null;
  modified: boolean;
  onPlanFirst: () => void;
  onRestore: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [groupMode, setGroupMode] = useState<GroupMode>("NONE");
  const [sortMode, setSortMode] = useState<SortMode>("UPDATED_DESC");
  const [destinationFilter, setDestinationFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [journeyFilter, setJourneyFilter] = useState<string>(
    allowedJourneyKinds && allowedJourneyKinds.length === 1
      ? allowedJourneyKinds[0]
      : "ALL"
  );
  const [tripTypeFilter, setTripTypeFilter] = useState<string>("ALL");
  const [budgetFilter, setBudgetFilter] = useState<string>("ALL");
  const [modifiedFilter, setModifiedFilter] = useState<string>("ALL");

  useEffect(() => {
    setSelectedIds((current) => {
      const availableIds = new Set(scenarios.map((item) => item.id));
      const next = current.filter((id) => availableIds.has(id));
      if (next.length !== current.length) {
        setMessage("Selection updated because some saved decisions changed.");
      }
      return next;
    });
  }, [scenarios]);

  const baselineSessionRepository = useMemo(
    () =>
      new SessionBaselineRepository(
        typeof window === "undefined" ? null : window.sessionStorage
      ),
    []
  );

  const viewableScenarios = useMemo(
    () =>
      allowedJourneyKinds && allowedJourneyKinds.length > 0
        ? scenarios.filter((item) => allowedJourneyKinds.includes(item.journey_kind))
        : scenarios,
    [allowedJourneyKinds, scenarios]
  );

  const selectedScenarios = useMemo(
    () => scenarios.filter((item) => selectedIds.includes(item.id)),
    [scenarios, selectedIds]
  );

  const selectedJourneyKinds = useMemo(
    () => [...new Set(selectedScenarios.map((item) => item.journey_kind))],
    [selectedScenarios]
  );

  const hasMixedSelection = selectedJourneyKinds.length > 1;

  const compatibleSelectedScenarios = useMemo(() => {
    if (hasMixedSelection) {
      return [];
    }
    if (selectedScenarios.length < 2) {
      return selectedScenarios;
    }
    const firstKind = selectedScenarios[0].journey_kind;
    return selectedScenarios.filter((item) => item.journey_kind === firstKind);
  }, [hasMixedSelection, selectedScenarios]);

  const destinations = useMemo(
    () => [
      ...new Set(
        viewableScenarios
          .map((item) => scenarioDestinationLabel(item))
          .filter(Boolean)
          .sort()
      ),
    ],
    [viewableScenarios]
  );

  const priorities = useMemo(
    () => [
      ...new Set(
        viewableScenarios.map((item) => item.scenario.priority).filter(Boolean).sort()
      ),
    ],
    [viewableScenarios]
  );

  const filteredScenarios = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return viewableScenarios.filter((item) => {
      const routeText = scenarioRouteSummary(item).toLowerCase();
      const priorityText = item.scenario.priority.toLowerCase();
      const kindText = item.journey_kind.toLowerCase();
      const searchable = `${item.name} ${routeText} ${priorityText} ${kindText}`.toLowerCase();

      const searchPass = !normalizedSearch || searchable.includes(normalizedSearch);
      const destinationPass =
        destinationFilter === "ALL" || scenarioDestinationLabel(item) === destinationFilter;
      const priorityPass =
        priorityFilter === "ALL" || item.scenario.priority === priorityFilter;
      const journeyPass =
        journeyFilter === "ALL" || item.journey_kind === journeyFilter;
      const tripTypePass =
        tripTypeFilter === "ALL" || scenarioTripType(item) === tripTypeFilter;
      const budgetPass =
        budgetFilter === "ALL" ||
        (budgetFilter === "WITH_BUDGET" && item.scenario.budget_limit !== null) ||
        (budgetFilter === "WITHOUT_BUDGET" && item.scenario.budget_limit === null);
      const modifiedPass =
        modifiedFilter === "ALL" ||
        (modifiedFilter === "MODIFIED" && modified && activeScenarioId === item.id) ||
        (modifiedFilter === "SAVED" && !(modified && activeScenarioId === item.id));

      return (
        searchPass &&
        destinationPass &&
        priorityPass &&
        journeyPass &&
        tripTypePass &&
        budgetPass &&
        modifiedPass
      );
    });
  }, [
    viewableScenarios,
    search,
    destinationFilter,
    priorityFilter,
    journeyFilter,
    tripTypeFilter,
    budgetFilter,
    modifiedFilter,
    modified,
    activeScenarioId,
  ]);

  const sortedScenarios = useMemo(() => {
    const withIndex = filteredScenarios.map((item, index) => ({ item, index }));

    withIndex.sort((a, b) => {
      if (sortMode === "NAME_ASC") {
        const byName = a.item.name.localeCompare(b.item.name);
        if (byName !== 0) {
          return byName;
        }
      }

      if (sortMode === "CREATED_DESC") {
        const byCreated = b.item.created_at.localeCompare(a.item.created_at);
        if (byCreated !== 0) {
          return byCreated;
        }
      }

      if (sortMode === "UPDATED_DESC") {
        const byUpdated = b.item.updated_at.localeCompare(a.item.updated_at);
        if (byUpdated !== 0) {
          return byUpdated;
        }
      }

      if (sortMode === "TOTAL_ASC" || sortMode === "TOTAL_DESC") {
        const left = a.item.snapshot.estimated_trip_total;
        const right = b.item.snapshot.estimated_trip_total;
        if (left !== null || right !== null) {
          if (left === null) {
            return 1;
          }
          if (right === null) {
            return -1;
          }
          if (left !== right) {
            return sortMode === "TOTAL_ASC" ? left - right : right - left;
          }
        }
      }

      const byName = a.item.name.localeCompare(b.item.name);
      if (byName !== 0) {
        return byName;
      }

      const byId = a.item.id.localeCompare(b.item.id);
      if (byId !== 0) {
        return byId;
      }

      return a.index - b.index;
    });

    return withIndex.map((entry) => entry.item);
  }, [filteredScenarios, sortMode]);

  const groupedScenarios = useMemo(() => {
    if (groupMode === "NONE") {
      return [{ label: "All scenarios", scenarios: sortedScenarios }];
    }

    const groups = new Map<string, SavedScenarioDefinition[]>();
    for (const item of sortedScenarios) {
      const key =
        groupMode === "DESTINATION"
          ? scenarioDestinationLabel(item)
          : groupMode === "PRIORITY"
            ? formatPriority(item.scenario.priority)
            : item.journey_kind === "MULTI_CITY"
              ? "Multi-City"
              : "Single Trip";
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)?.push(item);
    }

    return [...groups.entries()].map(([label, groupItems]) => ({
      label,
      scenarios: groupItems,
    }));
  }, [sortedScenarios, groupMode]);

  const visibleSelectedCount = useMemo(
    () => sortedScenarios.filter((item) => selectedIds.includes(item.id)).length,
    [selectedIds, sortedScenarios]
  );

  const hasScenarioData = viewableScenarios.length > 0;
  const hasMatches = sortedScenarios.length > 0;
  const hasFilters =
    destinationFilter !== "ALL" ||
    priorityFilter !== "ALL" ||
    journeyFilter !== "ALL" ||
    tripTypeFilter !== "ALL" ||
    budgetFilter !== "ALL" ||
    modifiedFilter !== "ALL";
  const hasSearch = search.trim().length > 0;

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

  const onClearAllFilters = () => {
    setSearch("");
    setDestinationFilter("ALL");
    setPriorityFilter("ALL");
    setJourneyFilter(
      allowedJourneyKinds && allowedJourneyKinds.length === 1
        ? allowedJourneyKinds[0]
        : "ALL"
    );
    setTripTypeFilter("ALL");
    setBudgetFilter("ALL");
    setModifiedFilter("ALL");
  };

  return (
    <section className="surface-card" aria-labelledby="decision-workspace-title">
      <h2 id="decision-workspace-title">Decision Workspace</h2>
      <p className="section-intro">Your travel decision center: organize saved trips, compare trade-offs, and continue the one you choose.</p>
      <p className="status-note">
        Next step: select up to 3 saved decisions, keep one baseline, then compare trade-offs.
      </p>

      {activeScenarioId ? (
        <p className="status-note" role="status">
          {modified
            ? "Current scenario is modified. Save as new or update intentionally."
            : "Current scenario matches a saved decision."}
        </p>
      ) : null}

      {!hasScenarioData ? (
        <section className="result-card" role="status">
          <h3>Keep your travel decisions together</h3>
          <p>
            Save a plan, experiment with different budgets and priorities, and come
            back when you are ready to decide.
          </p>
          <button type="button" className="primary-button" onClick={onPlanFirst}>
            Plan your first trip
          </button>
        </section>
      ) : null}

      {hasScenarioData ? (
        <>
          <div className="workspace-meta-row">
            <p className="status-note">Saved: {viewableScenarios.length}</p>
            <p className="status-note">Matching: {sortedScenarios.length}</p>
            <p className="status-note">Selected: {selectedIds.length} / 3</p>
            {visibleSelectedCount !== selectedIds.length ? (
              <p className="status-note">Visible selected: {visibleSelectedCount}</p>
            ) : null}
          </div>

          <div className="workspace-controls-grid">
            <div className="field-group workspace-search">
              <label htmlFor="workspace-search">Search decisions</label>
              <input
                id="workspace-search"
                type="search"
                placeholder="Search name, route, destination or priority"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="workspace-group">Group by</label>
              <select
                id="workspace-group"
                value={groupMode}
                onChange={(event) => setGroupMode(event.target.value as GroupMode)}
              >
                <option value="NONE">None</option>
                <option value="DESTINATION">Destination</option>
                <option value="PRIORITY">Priority</option>
                <option value="JOURNEY_TYPE">Journey type</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="workspace-sort">Sort by</label>
              <select
                id="workspace-sort"
                value={sortMode}
                onChange={(event) => setSortMode(event.target.value as SortMode)}
              >
                <option value="UPDATED_DESC">Recently updated</option>
                <option value="CREATED_DESC">Recently created</option>
                <option value="TOTAL_ASC">Lowest estimated total</option>
                <option value="TOTAL_DESC">Highest estimated total</option>
                <option value="NAME_ASC">Name A-Z</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="workspace-destination-filter">Destination</label>
              <select
                id="workspace-destination-filter"
                value={destinationFilter}
                onChange={(event) => setDestinationFilter(event.target.value)}
              >
                <option value="ALL">All</option>
                {destinations.map((destination) => (
                  <option key={destination} value={destination}>
                    {destination}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="workspace-priority-filter">Priority</label>
              <select
                id="workspace-priority-filter"
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
              >
                <option value="ALL">All</option>
                {priorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {formatPriority(priority)}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="workspace-journey-filter">Planning type</label>
              <select
                id="workspace-journey-filter"
                value={journeyFilter}
                onChange={(event) => setJourneyFilter(event.target.value)}
              >
                {(!allowedJourneyKinds || allowedJourneyKinds.length > 1) && <option value="ALL">All</option>}
                {(allowedJourneyKinds ?? ["SINGLE_TRIP", "MULTI_CITY"]).includes("SINGLE_TRIP") ? (
                  <option value="SINGLE_TRIP">Single Trip</option>
                ) : null}
                {(allowedJourneyKinds ?? ["SINGLE_TRIP", "MULTI_CITY"]).includes("MULTI_CITY") ? (
                  <option value="MULTI_CITY">Multi-City</option>
                ) : null}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="workspace-trip-type-filter">Trip type</label>
              <select
                id="workspace-trip-type-filter"
                value={tripTypeFilter}
                onChange={(event) => setTripTypeFilter(event.target.value)}
              >
                <option value="ALL">All</option>
                <option value="ROUND_TRIP">Round trip</option>
                <option value="ONE_WAY">One way</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="workspace-budget-filter">Budget</label>
              <select
                id="workspace-budget-filter"
                value={budgetFilter}
                onChange={(event) => setBudgetFilter(event.target.value)}
              >
                <option value="ALL">All</option>
                <option value="WITH_BUDGET">With budget limit</option>
                <option value="WITHOUT_BUDGET">Without budget limit</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="workspace-modified-filter">State</label>
              <select
                id="workspace-modified-filter"
                value={modifiedFilter}
                onChange={(event) => setModifiedFilter(event.target.value)}
              >
                <option value="ALL">All</option>
                <option value="MODIFIED">Modified current scenario</option>
                <option value="SAVED">Saved state</option>
              </select>
            </div>
          </div>

          <div className="trip-action-row">
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setSelectedIds([]);
                setMessage("");
              }}
              disabled={selectedIds.length === 0}
            >
              Clear compare selection
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={onClearAllFilters}
              disabled={!hasFilters && !hasSearch}
            >
              Clear filters
            </button>
          </div>

          {message ? <p className="field-error" role="status">{message}</p> : null}

          {!hasMatches ? (
            <section className="result-card" role="status">
              <h3>{hasSearch ? "No saved trips match your search" : "No decisions match these filters"}</h3>
              <p>
                {hasSearch
                  ? "Try a different search term or clear search to see all saved decisions."
                  : "Try relaxing your filters to find more decisions."}
              </p>
              <button type="button" className="secondary-button" onClick={onClearAllFilters}>
                {hasSearch ? "Clear search" : "Clear filters"}
              </button>
            </section>
          ) : null}

          {hasMatches
            ? groupedScenarios.map((group) => (
                <section key={group.label} className="workspace-group" aria-label={group.label}>
                  {groupMode !== "NONE" ? <h3 className="workspace-group-title">{group.label}</h3> : null}
                  <div className="trip-results" role="list" aria-label="Saved scenarios">
                    {group.scenarios.map((scenario) => (
                      <SavedScenarioCard
                        key={scenario.id}
                        scenario={scenario}
                        selected={selectedIds.includes(scenario.id)}
                        isActive={activeScenarioId === scenario.id}
                        isModified={Boolean(modified && activeScenarioId === scenario.id)}
                        onToggleSelect={onToggleSelect}
                        onRestore={onRestore}
                        onRename={onRename}
                        onDelete={onDelete}
                      />
                    ))}
                  </div>
                </section>
              ))
            : null}

          {selectedIds.length === 0 ? (
            <p className="status-note">Select saved scenarios to start a focused comparison.</p>
          ) : null}
          {selectedIds.length === 1 ? (
            <p className="status-note">Select one more scenario to compare differences.</p>
          ) : null}
          {selectedIds.length >= 2 ? (
            <p className="status-note" role="status">
              Compare mode is active. Review the decision brief, matrix, baseline deltas, then restore the scenario you choose.
            </p>
          ) : null}

          {hasMixedSelection ? (
            <section className="result-card" role="status">
              <h3>Comparison is unavailable for mixed journey types</h3>
              <p>
                Single-trip and multi-city decisions use different planning structures and
                cannot be directly compared.
              </p>
              <p>Remove one selection so only one journey type remains in compare.</p>
            </section>
          ) : null}

          {!hasMixedSelection ? (
            <ScenarioComparison
              scenarios={compatibleSelectedScenarios}
              baselineSession={baselineSessionRepository}
              onRestore={onRestore}
            />
          ) : null}
        </>
      ) : null}
    </section>
  );
}

function formatPriority(value: string): string {
  if (value === "LOWEST_COST") {
    return "Lowest Cost";
  }
  if (value === "COMFORT") {
    return "Comfort";
  }
  if (value === "BEST_VALUE") {
    return "Best Value";
  }
  return "Balanced";
}
