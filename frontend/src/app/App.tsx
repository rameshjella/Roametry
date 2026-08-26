import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { DecisionWorkspace } from "../features/decisionWorkspace/DecisionWorkspace";
import { DestinationDiscoveryPanel } from "../features/destinationDiscovery/DestinationDiscoveryPanel";
import { LocalDecisionWorkspaceRepository } from "../features/decisionWorkspace/localDecisionWorkspaceRepository";
import { DecisionWorkspaceRepositoryError } from "../features/decisionWorkspace/scenarioRepository";
import type { DestinationRecord } from "../types/destinations";
import type { JourneyKind, SavedScenarioDefinition } from "../features/decisionWorkspace/types";
import { FlightDiscoveryForm } from "../features/flightDiscovery/FlightDiscoveryForm";
import { HotelDiscoveryForm } from "../features/hotelDiscovery/HotelDiscoveryForm";
import { MultiCityPlanningForm } from "../features/multiCityPlanning/MultiCityPlanningForm";
import { PlanningPreviewForm } from "../features/planningPreview/PlanningPreviewForm";
import { TripPlanningForm } from "../features/tripPlanning/TripPlanningForm";

const sectionTitleById: Record<string, string> = {
  home: "Home",
  "journey-single": "Plan trip",
  "journey-compare": "Compare options",
  "journey-itinerary": "Build itinerary",
  "journey-multi": "Plan multi-city trip",
  "journey-workspace": "Decide",
  "journey-discovery": "Explore",
};

type HomeTripStartDraft = {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  travelers: string;
};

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
  const [activeSectionId, setActiveSectionId] = useState("home");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedDiscoveryDestination, setSelectedDiscoveryDestination] = useState<DestinationRecord | null>(null);
  const [tripStartDraft, setTripStartDraft] = useState<HomeTripStartDraft | null>(null);
  const [homeStartForm, setHomeStartForm] = useState<HomeTripStartDraft>({
    origin: "HYD",
    destination: "GOI",
    departureDate: "",
    returnDate: "",
    travelers: "2",
  });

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

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "").trim();
      if (hash && hash in sectionTitleById) {
        setActiveSectionId(hash);
      } else {
        setActiveSectionId("home");
      }
      setMobileNavOpen(false);
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => {
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, []);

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

  const pageTitle = sectionTitleById[activeSectionId] ?? sectionTitleById.home;
  const recentScenario = scenarios[0] ?? null;

  const focusSection = useCallback((sectionId: keyof typeof sectionTitleById) => {
    setActiveSectionId(sectionId);
    setMobileNavOpen(false);
  }, []);

  const restoreScenario = useCallback(
    (id: string) => {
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
        focusSection("journey-multi");
        return;
      }

      setLastActiveKind("SINGLE_TRIP");
      setTripRestoreRequestId(id);
      focusSection("journey-single");
    },
    [focusSection, repository]
  );

  const onSubmitHomeStart = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const destination = homeStartForm.destination.trim();
    if (!destination) {
      setWorkspaceMessage("Add a destination to start planning.");
      return;
    }

    setTripStartDraft({
      origin: homeStartForm.origin.trim() || "HYD",
      destination,
      departureDate: homeStartForm.departureDate.trim(),
      returnDate: homeStartForm.returnDate.trim(),
      travelers: homeStartForm.travelers.trim() || "2",
    });
    setSelectedDiscoveryDestination(null);
    setWorkspaceMessage("Planning starter is ready in Trip Planning. Review details, then select Find my options.");
    focusSection("journey-single");
  };

  return (
    <>
      <header className="app-header" aria-label="Roametry application shell">
        <div className="app-header-identity">
          <p className="brand">Roametry</p>
          <p className="app-header-tagline">Travel planning with clear decision support.</p>
        </div>

        <button
          type="button"
          className="mobile-nav-toggle"
          aria-expanded={mobileNavOpen}
          aria-controls="roametry-primary-nav"
          onClick={() => setMobileNavOpen((current) => !current)}
        >
          Menu
        </button>

        <nav
          id="roametry-primary-nav"
          className={`app-primary-nav ${mobileNavOpen ? "is-open" : ""}`}
          aria-label="Roametry primary navigation"
        >
          <a
            className={activeSectionId === "home" ? "is-active" : ""}
            href="#home"
            onClick={() => focusSection("home")}
          >
            Home
          </a>
          <a
            className={activeSectionId === "journey-single" ? "is-active" : ""}
            href="#journey-single"
            onClick={() => focusSection("journey-single")}
          >
            Plan a trip
          </a>
          <a
            className={activeSectionId === "journey-multi" ? "is-active" : ""}
            href="#journey-multi"
            onClick={() => focusSection("journey-multi")}
          >
            Multi-city
          </a>
          <a
            className={activeSectionId === "journey-compare" ? "is-active" : ""}
            href="#journey-compare"
            onClick={() => focusSection("journey-compare")}
          >
            Compare
          </a>
          <a
            className={activeSectionId === "journey-discovery" ? "is-active" : ""}
            href="#journey-discovery"
            onClick={() => focusSection("journey-discovery")}
          >
            Explore
          </a>
          <a
            className={activeSectionId === "journey-workspace" ? "is-active" : ""}
            href="#journey-workspace"
            onClick={() => focusSection("journey-workspace")}
          >
            Workspace
          </a>
          <a
            className={activeSectionId === "journey-itinerary" ? "is-active" : ""}
            href="#journey-itinerary"
            onClick={() => focusSection("journey-itinerary")}
          >
            Itinerary
          </a>
        </nav>

        <a className="app-header-cta" href="#journey-single" onClick={() => focusSection("journey-single")}>
          Plan a trip
        </a>
      </header>

      <main id="home" className="app-shell">
        <section className="shell-context" aria-live="polite">
          <h2 className="shell-page-title">{pageTitle}</h2>
          <p className="shell-page-subtitle">Plan, compare, and decide with real destination context and clear trade-offs.</p>
        </section>

        <section className="hero-card" aria-labelledby="roametry-title">
        <p className="brand">Roametry</p>
        <h1 id="roametry-title">
          Plan the trip, compare the options, and make a decision you can trust.
        </h1>
        <p className="subtext">
          Start with one destination or a full multi-city route, review real provider-backed availability labels,
          compare trade-offs, then build an itinerary with map context.
        </p>
        <p className="hero-guidance">This is a planning and decision product, not a booking engine.</p>
        <div className="hero-cta-row" aria-label="Primary journey shortcuts">
          <form className="home-start-form" onSubmit={onSubmitHomeStart} aria-label="Start planning quickly">
            <div className="home-start-grid">
              <div className="field-group">
                <label htmlFor="home-start-origin">From</label>
                <input
                  id="home-start-origin"
                  type="text"
                  value={homeStartForm.origin}
                  onChange={(event) => setHomeStartForm((current) => ({ ...current, origin: event.target.value }))}
                  placeholder="HYD"
                  autoComplete="off"
                />
              </div>
              <div className="field-group">
                <label htmlFor="home-start-destination">Destination</label>
                <input
                  id="home-start-destination"
                  type="text"
                  value={homeStartForm.destination}
                  onChange={(event) => setHomeStartForm((current) => ({ ...current, destination: event.target.value }))}
                  placeholder="Goa"
                  autoComplete="off"
                />
              </div>
              <div className="field-group">
                <label htmlFor="home-start-departure">Start date</label>
                <input
                  id="home-start-departure"
                  type="date"
                  value={homeStartForm.departureDate}
                  onChange={(event) =>
                    setHomeStartForm((current) => ({ ...current, departureDate: event.target.value }))
                  }
                />
              </div>
              <div className="field-group">
                <label htmlFor="home-start-return">End date</label>
                <input
                  id="home-start-return"
                  type="date"
                  value={homeStartForm.returnDate}
                  onChange={(event) => setHomeStartForm((current) => ({ ...current, returnDate: event.target.value }))}
                />
              </div>
              <div className="field-group">
                <label htmlFor="home-start-travelers">Travelers</label>
                <input
                  id="home-start-travelers"
                  type="number"
                  min={1}
                  value={homeStartForm.travelers}
                  onChange={(event) => setHomeStartForm((current) => ({ ...current, travelers: event.target.value }))}
                />
              </div>
            </div>
            <div className="hero-cta-row">
              <button type="submit" className="primary-button">
                Start planning
              </button>
              <a className="secondary-link-button" href="#journey-discovery" onClick={() => focusSection("journey-discovery")}>
                Explore destinations
              </a>
              <a className="secondary-link-button" href="#journey-workspace" onClick={() => focusSection("journey-workspace")}>
                View saved decisions
              </a>
            </div>
          </form>
        </div>

        <div className="hero-support-grid" aria-label="Home support information">
          <article className="hero-support-card">
            <h2>Real data trust, shown clearly</h2>
            <p>
              Destination search uses a real place provider. Flight and hotel results show whether a result
              is Demo, Sandbox, or Live so you can judge confidence before deciding.
            </p>
          </article>
          <article className="hero-support-card">
            <h2>Continue where you left off</h2>
            {recentScenario ? (
              <>
                <p>
                  Recent decision: <strong>{recentScenario.name}</strong>
                </p>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => restoreScenario(recentScenario.id)}
                >
                  Continue recent decision
                </button>
              </>
            ) : (
              <>
                <p>No saved decisions yet. Plan your first trip to unlock restore and compare.</p>
                <a
                  className="secondary-link-button"
                  href="#journey-workspace"
                  onClick={() => focusSection("journey-workspace")}
                >
                  View workspace
                </a>
              </>
            )}
          </article>
        </div>

        <nav className="journey-map" aria-label="Roametry planning journey">
          <a className="journey-step" href="#journey-discovery" onClick={() => focusSection("journey-discovery")}>
            1. Discover destinations
          </a>
          <a className="journey-step" href="#journey-single" onClick={() => focusSection("journey-single")}>
            2. Plan your trip
          </a>
          <a className="journey-step" href="#journey-single" onClick={() => focusSection("journey-single")}>
            3. Set Must, Prefer, Avoid
          </a>
          <a className="journey-step" href="#journey-compare" onClick={() => focusSection("journey-compare")}>
            4. Compare and decide
          </a>
          <a className="journey-step" href="#journey-workspace" onClick={() => focusSection("journey-workspace")}>
            5. Save and revisit
          </a>
          <a className="journey-step" href="#journey-itinerary" onClick={() => focusSection("journey-itinerary")}>
            6. Build itinerary and map
          </a>
        </nav>
      </section>

      <section className="surface-card workflow-strip" aria-label="How Roametry helps you decide">
        <article>
          <h2>Plan</h2>
          <p>Start with single-trip or multi-city planning based on how you are traveling.</p>
        </article>
        <article>
          <h2>Prioritize</h2>
          <p>Use Must, Prefer, and Avoid controls to express real constraints and trade-offs.</p>
        </article>
        <article>
          <h2>Explore options</h2>
          <p>Review ranked options with explicit source labels and practical trade-off detail.</p>
        </article>
        <article>
          <h2>Decide and build</h2>
          <p>Use Decision Brief and workspace continuity, then build an itinerary with map context.</p>
        </article>
      </section>

      <section className="app-primary-grid" aria-label="Primary planning surfaces">
        <section id="journey-single" className="app-journey-section" aria-label="Single destination planning flow">
          <p className="app-journey-kicker">Plan</p>
          <p className="app-journey-intro">
            Start here for most trips. Build one complete option set, refine preferences, then compare.
          </p>
          <section id="journey-compare" className="app-inline-context" aria-label="Compare options entry point">
            <h2>Compare flight, hotel, and trip trade-offs</h2>
            <p className="status-note">
              Trip Planning is where you compare total cost, duration, stops, fit, and decision brief trade-offs.
            </p>
          </section>
          <section id="journey-itinerary" className="app-inline-context" aria-label="Itinerary and map entry point">
            <h2>Build itinerary and map view</h2>
            <p className="status-note">
              After selecting a trip option, choose Build trip to generate the itinerary, map, and trip brief.
            </p>
          </section>
          <TripPlanningForm
            restoreScenarioRequestId={tripRestoreRequestId}
            onRestoreScenarioRequestHandled={() => setTripRestoreRequestId(null)}
            workspaceSyncToken={workspaceSyncToken}
            onWorkspaceChanged={onWorkspaceChanged}
            onDecisionStateChange={onTripDecisionStateChange}
            prefillDestination={selectedDiscoveryDestination}
            startDraft={tripStartDraft}
            onStartDraftHandled={() => setTripStartDraft(null)}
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
          onPlanFirst={() => setWorkspaceMessage("Save a trip decision from the planners above.")}
          onRestore={restoreScenario}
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
          <DestinationDiscoveryPanel
            onPlanDestination={(destination) => {
              setSelectedDiscoveryDestination(destination);
              setWorkspaceMessage(
                `Discovery selected ${destination.name}. Trip Planning is ready with this destination.`
              );
              focusSection("journey-single");
            }}
          />
          <HotelDiscoveryForm />
          <FlightDiscoveryForm />
          <PlanningPreviewForm />
        </div>
      </section>
      </main>
    </>
  );
}
