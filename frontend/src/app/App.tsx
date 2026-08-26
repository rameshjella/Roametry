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
          Plan, compare, and choose your next trip with confidence.
        </h1>
        <p className="subtext">
          Roametry helps you move from travel intent to a confident decision with
          deterministic options, clear trade-offs, and save-and-restore continuity.
        </p>
        <p className="hero-guidance">
          Follow the journey: plan once, refine preferences, compare options, and save your decision.
        </p>
        <nav className="journey-map" aria-label="Roametry planning journey">
          <a className="journey-step" href="#journey-single">1. Start with one destination</a>
          <a className="journey-step" href="#journey-multi">2. Expand to multiple cities</a>
          <a className="journey-step" href="#journey-workspace">3. Compare and decide</a>
          <a className="journey-step" href="#journey-discovery">4. Explore individual domains</a>
        </nav>
      </section>

      <section id="journey-single" className="app-journey-section" aria-label="Single destination planning flow">
        <p className="app-journey-kicker">Plan</p>
        <p className="app-journey-intro">
          Start with one destination to get a complete flight + stay view, then refine with preferences.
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
          Build ordered legs and stays when your trip spans multiple cities.
        </p>
        <MultiCityPlanningForm
          restoreScenarioRequestId={multiCityRestoreRequestId}
          onRestoreScenarioRequestHandled={() => setMultiCityRestoreRequestId(null)}
          workspaceSyncToken={workspaceSyncToken}
          onWorkspaceChanged={onWorkspaceChanged}
          onDecisionStateChange={onMultiCityDecisionStateChange}
        />
      </section>

      <section id="journey-workspace" className="app-journey-section" aria-label="Decision and comparison flow">
        <p className="app-journey-kicker">Decide</p>
        <p className="app-journey-intro">
          Compare saved decisions, keep a baseline, and restore the option you want to finalize.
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
          Use individual discovery tools when you want quick validation for flights, stays, or request readiness.
        </p>
        <HotelDiscoveryForm />
        <FlightDiscoveryForm />
        <PlanningPreviewForm />
      </section>
    </main>
  );
}
