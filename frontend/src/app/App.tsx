import { useCallback, useEffect, useMemo, useState } from "react";

import { DecisionWorkspace } from "../features/decisionWorkspace/DecisionWorkspace";
import { LocalDecisionWorkspaceRepository } from "../features/decisionWorkspace/localDecisionWorkspaceRepository";
import { DecisionWorkspaceRepositoryError } from "../features/decisionWorkspace/scenarioRepository";
import type { JourneyKind, SavedScenarioDefinition } from "../features/decisionWorkspace/types";
import { FlightDiscoveryForm } from "../features/flightDiscovery/FlightDiscoveryForm";
import { HotelDiscoveryForm } from "../features/hotelDiscovery/HotelDiscoveryForm";
import { MultiCityPlanningForm } from "../features/multiCityPlanning/MultiCityPlanningForm";
import { PlanningPreviewForm } from "../features/planningPreview/PlanningPreviewForm";
import { TripPlanningForm } from "../features/tripPlanning/TripPlanningForm";

export function App() {
  const repository = useMemo(
    () =>
      new LocalDecisionWorkspaceRepository(
        typeof window === "undefined" ? null : window.localStorage
      ),
    []
  );

  const [scenarios, setScenarios] = useState<SavedScenarioDefinition[]>([]);
  const [workspaceMessage, setWorkspaceMessage] = useState("");
  const [workspaceSyncToken, setWorkspaceSyncToken] = useState(0);

  const [tripRestoreRequestId, setTripRestoreRequestId] = useState<string | null>(null);
  const [multiCityRestoreRequestId, setMultiCityRestoreRequestId] = useState<string | null>(null);

  const [tripState, setTripState] = useState<{ activeScenarioId: string | null; modified: boolean }>({
    activeScenarioId: null,
    modified: false,
  });
  const [multiCityState, setMultiCityState] = useState<{ activeScenarioId: string | null; modified: boolean }>({
    activeScenarioId: null,
    modified: false,
  });
  const [lastActiveKind, setLastActiveKind] = useState<JourneyKind | null>(null);

  const refreshWorkspace = useCallback(() => {
    try {
      setScenarios(repository.list());
    } catch (error) {
      setScenarios([]);
      setWorkspaceMessage(
        error instanceof DecisionWorkspaceRepositoryError
          ? error.message
          : "Decision Workspace is temporarily unavailable."
      );
    }
  }, [repository]);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

  const activeState = useMemo(() => {
    if (lastActiveKind === "MULTI_CITY") {
      return multiCityState;
    }
    if (lastActiveKind === "SINGLE_TRIP") {
      return tripState;
    }
    if (tripState.activeScenarioId) {
      return tripState;
    }
    if (multiCityState.activeScenarioId) {
      return multiCityState;
    }
    return { activeScenarioId: null, modified: false };
  }, [lastActiveKind, multiCityState, tripState]);

  const onWorkspaceChanged = useCallback(() => {
    refreshWorkspace();
    setWorkspaceSyncToken((current) => current + 1);
  }, [refreshWorkspace]);

  const onMultiCityDecisionStateChange = useCallback(
    (state: { journeyKind: "MULTI_CITY"; activeScenarioId: string | null; modified: boolean }) => {
      setMultiCityState({
        activeScenarioId: state.activeScenarioId,
        modified: state.modified,
      });
      if (state.activeScenarioId) {
        setLastActiveKind("MULTI_CITY");
      }
    },
    []
  );

  const onTripDecisionStateChange = useCallback(
    (state: { journeyKind: "SINGLE_TRIP"; activeScenarioId: string | null; modified: boolean }) => {
      setTripState({
        activeScenarioId: state.activeScenarioId,
        modified: state.modified,
      });
      if (state.activeScenarioId) {
        setLastActiveKind("SINGLE_TRIP");
      }
    },
    []
  );

  return (
    <main className="app-shell">
      <section className="hero-card" aria-labelledby="roametry-title">
        <p className="brand">Roametry</p>
        <h1 id="roametry-title">
          From travel idea to confident decision in one place.
        </h1>
        <p className="subtext">
          Tell Roametry where you want to go, when you want to travel, and what matters most.
          Roametry composes realistic options, explains trade-offs, and helps you keep a decision
          you can revisit.
        </p>
        <div className="hero-cta-row" aria-label="Primary journey shortcuts">
          <a className="primary-link-button" href="#journey-single">Start trip planning</a>
          <a className="secondary-link-button" href="#journey-workspace">Open decision workspace</a>
          <a className="secondary-link-button" href="#journey-multi">Plan a multi-city journey</a>
        </div>
        <nav className="journey-map" aria-label="Roametry planning journey">
          <a className="journey-step" href="#journey-single">1. Start with one destination</a>
          <a className="journey-step" href="#journey-multi">2. Expand to multiple cities</a>
          <a className="journey-step" href="#journey-workspace">3. Compare and decide</a>
          <a className="journey-step" href="#journey-discovery">4. Explore individual domains</a>
        </nav>
      </section>

      <section className="surface-card workflow-strip" aria-label="How Roametry helps you decide">
        <article>
          <h2>Plan</h2>
          <p>Enter one trip request once. Roametry builds coherent flight + stay options.</p>
        </article>
        <article>
          <h2>Refine</h2>
          <p>Use Must, Prefer, and Avoid controls to shape ranking without hidden AI behavior.</p>
        </article>
        <article>
          <h2>Decide</h2>
          <p>Use Decision Brief and baseline comparison to understand trade-offs clearly.</p>
        </article>
        <article>
          <h2>Revisit</h2>
          <p>Save, restore, compare, and keep continuity in the Decision Workspace.</p>
        </article>
      </section>

      <section className="app-primary-grid" aria-label="Primary planning surfaces">
        <section id="journey-single" className="app-journey-section" aria-label="Single destination planning flow">
          <p className="app-journey-kicker">Plan</p>
          <p className="app-journey-intro">
            Start here for most trips. Build one complete option set, refine preferences, then compare.
          </p>
          <TripPlanningForm
            restoreScenarioRequestId={tripRestoreRequestId}
            onRestoreScenarioRequestHandled={() => setTripRestoreRequestId(null)}
            workspaceSyncToken={workspaceSyncToken}
            onWorkspaceChanged={onWorkspaceChanged}
            onDecisionStateChange={onTripDecisionStateChange}
          />
        </section>

        <section id="journey-multi" className="app-journey-section" aria-label="Multi-city planning flow">
          <p className="app-journey-kicker">Expand</p>
          <p className="app-journey-intro">
            Use this when the trip has multiple stops. Keep leg order, stay dates, and journey totals aligned.
          </p>
          <MultiCityPlanningForm
            restoreScenarioRequestId={multiCityRestoreRequestId}
            onRestoreScenarioRequestHandled={() => setMultiCityRestoreRequestId(null)}
            workspaceSyncToken={workspaceSyncToken}
            onWorkspaceChanged={onWorkspaceChanged}
            onDecisionStateChange={onMultiCityDecisionStateChange}
          />
        </section>
      </section>

      <section id="journey-workspace" className="app-journey-section" aria-label="Decision and comparison flow">
        <p className="app-journey-kicker">Decide</p>
        <p className="app-journey-intro">
          Move from options to commitment: compare saved decisions, keep a baseline, and restore what you want to finalize.
        </p>
        <DecisionWorkspace
          scenarios={scenarios}
          activeScenarioId={activeState.activeScenarioId}
          modified={activeState.modified}
          onPlanFirst={() => setWorkspaceMessage("Save a trip or journey decision from the planners above.")}
          onRestore={(id) => {
            const scenario = repository.get(id);
            if (!scenario) {
              setWorkspaceMessage("Saved scenario not found.");
              return;
            }

            setWorkspaceMessage(
              scenario.journey_kind === "MULTI_CITY"
                ? "Restoring Multi-City journey decision..."
                : "Restoring Single Trip decision..."
            );

            if (scenario.journey_kind === "MULTI_CITY") {
              setLastActiveKind("MULTI_CITY");
              setMultiCityRestoreRequestId(id);
              return;
            }

            setLastActiveKind("SINGLE_TRIP");
            setTripRestoreRequestId(id);
          }}
          onRename={(id, name) => {
            try {
              repository.rename(id, name);
              onWorkspaceChanged();
              setWorkspaceMessage("Scenario renamed.");
            } catch (error) {
              setWorkspaceMessage(error instanceof Error ? error.message : "Unable to rename scenario.");
            }
          }}
          onDelete={(id) => {
            try {
              repository.delete(id);
              onWorkspaceChanged();
              setWorkspaceMessage("Scenario deleted.");
            } catch (error) {
              setWorkspaceMessage(error instanceof Error ? error.message : "Unable to delete scenario.");
            }
          }}
        />
      </section>

      {workspaceMessage ? (
        <p className="status-note" role="status">
          {workspaceMessage}
        </p>
      ) : null}

      <section id="journey-discovery" className="app-journey-section" aria-label="Domain discovery flow">
        <p className="app-journey-kicker">Explore</p>
        <p className="app-journey-intro">
          Use individual tools for quick domain checks when you are not running the full planner workflow.
        </p>
        <div className="explore-grid">
          <HotelDiscoveryForm />
          <FlightDiscoveryForm />
          <PlanningPreviewForm />
        </div>
      </section>
    </main>
  );
}
