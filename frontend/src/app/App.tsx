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
          Plan, compare, and understand complete trip options with transparent costs.
        </h1>
        <p className="subtext">
          BUILD-13 unifies the Decision Workspace so single-trip and multi-city
          decisions can be managed from one coherent hub.
        </p>
      </section>
      <MultiCityPlanningForm
        restoreScenarioRequestId={multiCityRestoreRequestId}
        onRestoreScenarioRequestHandled={() => setMultiCityRestoreRequestId(null)}
        workspaceSyncToken={workspaceSyncToken}
        onWorkspaceChanged={onWorkspaceChanged}
        onDecisionStateChange={onMultiCityDecisionStateChange}
      />
      <TripPlanningForm
        restoreScenarioRequestId={tripRestoreRequestId}
        onRestoreScenarioRequestHandled={() => setTripRestoreRequestId(null)}
        workspaceSyncToken={workspaceSyncToken}
        onWorkspaceChanged={onWorkspaceChanged}
        onDecisionStateChange={onTripDecisionStateChange}
      />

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

      {workspaceMessage ? (
        <p className="status-note" role="status">
          {workspaceMessage}
        </p>
      ) : null}

      <HotelDiscoveryForm />
      <FlightDiscoveryForm />
      <PlanningPreviewForm />
    </main>
  );
}
