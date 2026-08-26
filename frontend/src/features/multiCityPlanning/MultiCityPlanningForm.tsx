import { FormEvent, useEffect, useMemo, useState } from "react";

import { ApiClientError, ValidationApiError } from "../../services/apiClient";
import { evaluateConstraintRecovery } from "../../services/tripRecoveryApi";
import {
  planMultiCityJourney,
  planMultiCityJourneyWithPreferences,
} from "../../services/tripPlanningApi";
import type { ValidationMessage } from "../../types/planning";
import type {
  ConstraintAwareDecisionFit,
  ConstraintAwareMultiCityPlanningResponse,
  ConstraintRecoveryResponse,
  MultiCityPlanningResponse,
  MultiCityPriority,
  MultiCityTripRequest,
  TravelPreferenceProfile,
} from "../../types/trips";
import { SaveScenarioDialog } from "../decisionWorkspace/SaveScenarioDialog";
import { LocalDecisionWorkspaceRepository } from "../decisionWorkspace/localDecisionWorkspaceRepository";
import { type DecisionWorkspaceRepository } from "../decisionWorkspace/scenarioRepository";
import { normalizeScenarioName } from "../decisionWorkspace/scenarioValidation";
import {
  isMultiCityScenario,
  type SaveScenarioInput,
  type SavedScenarioDefinition,
} from "../decisionWorkspace/types";
import { TripPreferencePanel } from "../tripPreferences/TripPreferencePanel";
import {
  DEFAULT_PREFERENCES,
  hasActivePreferences,
} from "../tripPreferences/preferenceProfile";
import { summarizePreferences } from "../tripPreferences/preferenceSummary";
import { ConstraintRecoveryPanel } from "../tripRecovery/ConstraintRecoveryPanel";
import { DecisionBriefPanel } from "../decisionBrief/DecisionBriefPanel";
import {
  buildMultiCityDecisionBrief,
  type DecisionBriefBaselineContext,
} from "../decisionBrief/decisionBrief";
import { ItineraryBuilderPanel } from "../itineraryBuilder/ItineraryBuilderPanel";
import { buildMultiCityItinerary } from "../itineraryBuilder/itineraryBuilder";
import {
  ItineraryRepositoryError,
  LocalItineraryRepository,
} from "../itineraryBuilder/localItineraryRepository";
import type { SavedItineraryDefinition } from "../itineraryBuilder/types";

type UiStatus =
  | "IDLE"
  | "LOADING"
  | "SUCCESS"
  | "PARTIAL_SUCCESS"
  | "EMPTY"
  | "VALIDATION_ERROR"
  | "API_ERROR";

type LegInput = {
  origin: string;
  destination: string;
  departureDate: string;
};

type StayInput = {
  destination: string;
  checkInDate: string;
  checkOutDate: string;
};

type SaveDialogMode = "NEW" | "UPDATE";

type MultiCityPlanningFormProps = {
  restoreScenarioRequestId?: string | null;
  onRestoreScenarioRequestHandled?: () => void;
  workspaceSyncToken?: number;
  onWorkspaceChanged?: () => void;
  onDecisionStateChange?: (state: {
    journeyKind: "MULTI_CITY";
    activeScenarioId: string | null;
    modified: boolean;
  }) => void;
};

const initialLegs: LegInput[] = [
  { origin: "HYD", destination: "DEL", departureDate: "" },
  { origin: "DEL", destination: "GOI", departureDate: "" },
];

const initialStays: StayInput[] = [
  { destination: "DEL", checkInDate: "", checkOutDate: "" },
  { destination: "GOI", checkInDate: "", checkOutDate: "" },
];

const MAX_COMPARE_SELECTION = 3;

export function MultiCityPlanningForm({
  restoreScenarioRequestId = null,
  onRestoreScenarioRequestHandled,
  workspaceSyncToken,
  onWorkspaceChanged,
  onDecisionStateChange,
}: MultiCityPlanningFormProps = {}) {
  const [legs, setLegs] = useState<LegInput[]>(initialLegs);
  const [stays, setStays] = useState<StayInput[]>(initialStays);
  const [travelers, setTravelers] = useState("2");
  const [rooms, setRooms] = useState("1");
  const [priority, setPriority] = useState<MultiCityPriority>("BALANCED");
  const [budgetLimit, setBudgetLimit] = useState("");

  const [status, setStatus] = useState<UiStatus>("IDLE");
  const [response, setResponse] = useState<MultiCityPlanningResponse | null>(null);
  const [validationMessages, setValidationMessages] = useState<ValidationMessage[]>([]);
  const [apiMessage, setApiMessage] = useState("");
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [focusedOptionId, setFocusedOptionId] = useState<string | null>(null);
  const [selectionMessage, setSelectionMessage] = useState("");
  const [lastPlanRequest, setLastPlanRequest] = useState<MultiCityTripRequest | null>(null);
  const [preferences, setPreferences] = useState<TravelPreferenceProfile>(DEFAULT_PREFERENCES);
  const [preferenceResult, setPreferenceResult] =
    useState<ConstraintAwareMultiCityPlanningResponse | null>(null);
  const [recoveryResult, setRecoveryResult] = useState<ConstraintRecoveryResponse | null>(null);
  const preferenceSummary = useMemo(() => summarizePreferences(preferences), [preferences]);

  const [workspaceMessage, setWorkspaceMessage] = useState("");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveDialogMode, setSaveDialogMode] = useState<SaveDialogMode>("NEW");
  const [saveDialogError, setSaveDialogError] = useState("");
  const [saveDialogDefaultName, setSaveDialogDefaultName] = useState("");
  const [activeSavedScenarioId, setActiveSavedScenarioId] = useState<string | null>(null);
  const [activeSavedScenarioName, setActiveSavedScenarioName] = useState("");
  const [restoredFingerprint, setRestoredFingerprint] = useState("");
  const [restoredBaselineOptionId, setRestoredBaselineOptionId] = useState<string | null>(null);
  const [activeItinerary, setActiveItinerary] =
    useState<SavedItineraryDefinition | null>(null);

  const repository: DecisionWorkspaceRepository = useMemo(
    () =>
      new LocalDecisionWorkspaceRepository(
        typeof window === "undefined" ? null : window.localStorage
      ),
    []
  );

  const itineraryRepository = useMemo(
    () =>
      new LocalItineraryRepository(
        typeof window === "undefined" ? null : window.localStorage
      ),
    []
  );

  useEffect(() => {
    if (!restoreScenarioRequestId) {
      return;
    }

    void onRestoreScenario(restoreScenarioRequestId).finally(() => {
      onRestoreScenarioRequestHandled?.();
    });
  }, [restoreScenarioRequestId]);

  useEffect(() => {
    if (!workspaceSyncToken || !activeSavedScenarioId) {
      return;
    }
    const record = repository.get(activeSavedScenarioId);
    if (!record || !isMultiCityScenario(record)) {
      setActiveSavedScenarioId(null);
      setActiveSavedScenarioName("");
      setRestoredFingerprint("");
      setRestoredBaselineOptionId(null);
      return;
    }
    setActiveSavedScenarioName(record.name);
    const existingItinerary = itineraryRepository.findByScenarioId(record.id);
    setActiveItinerary(existingItinerary);
  }, [workspaceSyncToken, activeSavedScenarioId, repository]);

  const messageMap = useMemo(() => {
    return validationMessages.reduce<Record<string, string>>((acc, message) => {
      if (!acc[message.field]) {
        acc[message.field] = message.message;
      }
      return acc;
    }, {});
  }, [validationMessages]);

  const currentRequest: MultiCityTripRequest = useMemo(
    () => ({
      travelers: Number(travelers),
      rooms: Number(rooms),
      trip_type: "ONE_WAY",
      priority,
      budget_limit: budgetLimit ? Number(budgetLimit) : null,
      legs: legs.map((item, index) => ({
        sequence: index + 1,
        origin: item.origin,
        destination: item.destination,
        departure_date: item.departureDate,
      })),
      stays: stays.map((item, index) => ({
        sequence: index + 1,
        destination: item.destination,
        check_in_date: item.checkInDate,
        check_out_date: item.checkOutDate,
        travelers: null,
        rooms: null,
      })),
    }),
    [budgetLimit, legs, priority, rooms, stays, travelers]
  );

  const journeySummary = useMemo(() => {
    const lines: string[] = [];
    const firstLeg = legs[0];
    const lastLeg = legs[legs.length - 1];
    if (firstLeg?.origin.trim() && lastLeg?.destination.trim()) {
      lines.push(`${firstLeg.origin.trim()} -> ${lastLeg.destination.trim()}`);
    }

    const departureDates = legs.map((item) => item.departureDate.trim()).filter(Boolean);
    const stayCheckoutDates = stays.map((item) => item.checkOutDate.trim()).filter(Boolean);
    const start = departureDates[0] ?? "";
    const end = stayCheckoutDates[stayCheckoutDates.length - 1] ?? "";
    if (start && end) {
      lines.push(`${start} -> ${end}`);
    }

    if (travelers.trim()) {
      lines.push(`${travelers.trim()} traveler(s)`);
    }
    if (rooms.trim()) {
      lines.push(`${rooms.trim()} room(s)`);
    }
    lines.push("Trip type: one way");

    return lines;
  }, [legs, rooms, stays, travelers]);

  const currentFingerprint = useMemo(() => {
    return JSON.stringify({
      request: currentRequest,
      selectedOptionIds: [...selectedOptionIds].sort(),
      preferences,
    });
  }, [currentRequest, preferences, selectedOptionIds]);

  useEffect(() => {
    const modified =
      Boolean(activeSavedScenarioId) &&
      Boolean(restoredFingerprint) &&
      currentFingerprint !== restoredFingerprint;

    onDecisionStateChange?.({
      journeyKind: "MULTI_CITY",
      activeScenarioId: activeSavedScenarioId,
      modified,
    });
  }, [activeSavedScenarioId, currentFingerprint, onDecisionStateChange, restoredFingerprint]);

  const modifiedFromSaved =
    Boolean(activeSavedScenarioId) &&
    Boolean(restoredFingerprint) &&
    currentFingerprint !== restoredFingerprint;

  const evaluationMap = useMemo(
    () =>
      new Map(
        (preferenceResult?.evaluated_options ?? []).map((item) => [
          item.multi_city_option_id,
          item.decision_fit,
        ])
      ),
    [preferenceResult]
  );

  const currentBaselineContext: DecisionBriefBaselineContext | null =
    restoredBaselineOptionId
      ? {
          journey_kind: "MULTI_CITY",
          option_id: restoredBaselineOptionId,
          source_label: activeSavedScenarioName
            ? `Saved scenario baseline: ${activeSavedScenarioName}`
            : "Saved scenario baseline",
        }
      : selectedOptionIds.length > 1
        ? {
            journey_kind: "MULTI_CITY",
            option_id: selectedOptionIds[0],
            source_label: "Current comparison baseline",
          }
        : null;

  const onBuildItinerary = () => {
    if (!response || !activeSavedScenarioId) {
      setWorkspaceMessage("Save this scenario before building an itinerary.");
      return;
    }

    const selectedId =
      focusedOptionId ?? selectedOptionIds[selectedOptionIds.length - 1] ?? null;
    if (!selectedId) {
      setWorkspaceMessage("Choose a journey option before building your itinerary.");
      return;
    }

    const selectedOption = response.trip_options.find(
      (item) => item.multi_city_option_id === selectedId
    );
    if (!selectedOption) {
      setWorkspaceMessage(
        "Selected journey option is unavailable after recalculation. Choose an available option and try again."
      );
      return;
    }

    try {
      const brief = buildMultiCityDecisionBrief(
        response,
        evaluationMap,
        selectedId,
        currentBaselineContext
      );
      const draft = buildMultiCityItinerary({
        scenarioId: activeSavedScenarioId,
        scenarioName: activeSavedScenarioName || "Multi-city itinerary",
        response,
        selectedOption,
        brief,
      });

      const existing = itineraryRepository.findByScenarioId(activeSavedScenarioId);
      const toSave =
        existing !== null
          ? {
              ...draft,
              id: existing.id,
              created_at: existing.created_at,
              status: existing.status,
            }
          : draft;

      const saved = itineraryRepository.save(toSave);
      setActiveItinerary(saved);
      setWorkspaceMessage(
        existing
          ? "Multi-city itinerary updated from your latest chosen option."
          : "Multi-city itinerary created."
      );
    } catch (error) {
      setWorkspaceMessage(
        error instanceof ItineraryRepositoryError
          ? error.message
          : "Unable to build itinerary right now."
      );
    }
  };

  const onUpdateItineraryStatus = (statusValue: SavedItineraryDefinition["status"]) => {
    if (!activeItinerary) {
      return;
    }
    try {
      const updated = itineraryRepository.updateStatus(activeItinerary.id, statusValue);
      setActiveItinerary(updated);
      setWorkspaceMessage(`Itinerary status updated to ${statusValue.toLowerCase()}.`);
    } catch (error) {
      setWorkspaceMessage(
        error instanceof ItineraryRepositoryError
          ? error.message
          : "Unable to update itinerary status."
      );
    }
  };

  const onDeleteItinerary = () => {
    if (!activeItinerary) {
      return;
    }
    try {
      itineraryRepository.delete(activeItinerary.id);
      setActiveItinerary(null);
      setWorkspaceMessage("Trip itinerary deleted.");
    } catch (error) {
      setWorkspaceMessage(
        error instanceof ItineraryRepositoryError
          ? error.message
          : "Unable to delete itinerary."
      );
    }
  };

  const onAddStop = () => {
    setLegs((current) => {
      const lastDestination = current[current.length - 1]?.destination || "";
      return [...current, { origin: lastDestination, destination: "", departureDate: "" }];
    });

    setStays((current) => [...current, { destination: "", checkInDate: "", checkOutDate: "" }]);
  };

  const onRemoveStop = (index: number) => {
    if (legs.length <= 2) {
      return;
    }
    setLegs((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setStays((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("LOADING");
    setValidationMessages([]);
    setApiMessage("");
    setSelectionMessage("");
    setResponse(null);
    setFocusedOptionId(null);
    setActiveSavedScenarioId(null);
    setActiveSavedScenarioName("");
    setRestoredFingerprint("");
    setRestoredBaselineOptionId(null);
    setPreferenceResult(null);
    setRecoveryResult(null);

    const payload = currentRequest;

    try {
      const hasPreferences = hasActivePreferences(preferences);
      const result = hasPreferences
        ? await planMultiCityJourneyWithPreferences({
            trip_request: payload,
            preferences,
          })
        : null;
      setPreferenceResult(result);
      const planningResult = result
        ? {
            ...result.planning,
            trip_options: reorderMultiCityOptions(result.planning, result.ranked_option_ids),
          }
        : await planMultiCityJourney(payload);
      setResponse(planningResult);
      setLastPlanRequest(payload);
      setSelectedOptionIds([]);
      setFocusedOptionId(null);

      if (planningResult.planning_status === "PARTIAL_SUCCESS") {
        setStatus("PARTIAL_SUCCESS");
      } else if (planningResult.trip_options.length === 0) {
        setStatus("EMPTY");
      } else {
        setStatus("SUCCESS");
      }

      if (
        result &&
        hasHardConstraints(preferences) &&
        result.summary.eligible_candidates === 0
      ) {
        const recovery = await evaluateConstraintRecovery({
          journey_kind: "MULTI_CITY",
          base_request: null,
          multi_city_request: payload,
          preference_profile: preferences,
          recovery_limit: 3,
        });
        setRecoveryResult(recovery);
      }
    } catch (error) {
      if (error instanceof ValidationApiError) {
        setValidationMessages(error.details.map((item) => ({ ...item, severity: "error" })));
        setStatus("VALIDATION_ERROR");
        return;
      }

      setApiMessage(
        error instanceof ApiClientError
          ? error.message
          : "Unable to plan a multi-city journey right now."
      );
      setStatus("API_ERROR");
    }
  };

  const onToggleSelection = (optionId: string) => {
    setSelectionMessage("");
    setSelectedOptionIds((current) => {
      if (current.includes(optionId)) {
        return current.filter((item) => item !== optionId);
      }
      if (current.length >= MAX_COMPARE_SELECTION) {
        setSelectionMessage("You can compare up to 3 options at a time.");
        return current;
      }
      return [...current, optionId];
    });
  };

  const onOpenSaveDialog = (mode: SaveDialogMode) => {
    if (!lastPlanRequest || !response) {
      setWorkspaceMessage("Plan a multi-city journey before saving a decision.");
      return;
    }

    setSaveDialogMode(mode);
    setSaveDialogError("");
    setSaveDialogDefaultName(
      mode === "UPDATE" && activeSavedScenarioName
        ? activeSavedScenarioName
        : suggestedScenarioName(lastPlanRequest.legs)
    );
    setSaveDialogOpen(true);
  };

  const onConfirmSaveScenario = (name: string) => {
    if (!lastPlanRequest || !response) {
      return;
    }

    const input: SaveScenarioInput = {
      name,
      journey_kind: "MULTI_CITY",
      multi_city_request: lastPlanRequest,
      scenario: {
        travelers: null,
        rooms: null,
        budget_limit: lastPlanRequest.budget_limit,
        priority: lastPlanRequest.priority,
      },
      selected_option_ids: selectedOptionIds,
      snapshot: buildMultiCitySnapshot(response),
      preferences,
    };

    try {
      let stored: SavedScenarioDefinition;
      if (saveDialogMode === "UPDATE" && activeSavedScenarioId) {
        stored = repository.update(activeSavedScenarioId, input);
      } else {
        stored = repository.save(input);
      }

      onWorkspaceChanged?.();
      setActiveSavedScenarioId(stored.id);
      setActiveSavedScenarioName(stored.name);
      setRestoredFingerprint(currentFingerprint);
      setRestoredBaselineOptionId(stored.selected_option_ids[0] ?? null);
      setWorkspaceMessage(
        saveDialogMode === "UPDATE"
          ? "Saved multi-city decision updated successfully."
          : "Multi-city decision saved to your Decision Workspace."
      );
      setSaveDialogOpen(false);
    } catch (error) {
      setSaveDialogError(error instanceof Error ? error.message : "Unable to save decision.");
    }
  };

  const onRestoreScenario = async (scenarioId: string) => {
    try {
      const scenario = repository.get(scenarioId);
      if (!scenario) {
        setWorkspaceMessage("Saved scenario not found.");
        return;
      }

      if (!isMultiCityScenario(scenario)) {
        setWorkspaceMessage("This decision belongs to Trip Planning. Restore it there.");
        return;
      }

      setWorkspaceMessage("Recalculating your saved multi-city decision...");
      setStatus("LOADING");

      const request = scenario.multi_city_request;
      setLegs(
        request.legs.map((item) => ({
          origin: item.origin,
          destination: item.destination,
          departureDate: item.departure_date,
        }))
      );
      setStays(
        request.stays.map((item) => ({
          destination: item.destination,
          checkInDate: item.check_in_date,
          checkOutDate: item.check_out_date,
        }))
      );
      setTravelers(String(request.travelers));
      setRooms(String(request.rooms));
      setPriority(request.priority);
      setBudgetLimit(request.budget_limit !== null ? String(request.budget_limit) : "");
      setPreferences(scenario.preferences ?? DEFAULT_PREFERENCES);
      setLastPlanRequest(request);

      const hasPreferences = hasActivePreferences(
        scenario.preferences ?? DEFAULT_PREFERENCES
      );
      const preferencePlanning = hasPreferences
        ? await planMultiCityJourneyWithPreferences({
            trip_request: request,
            preferences: scenario.preferences ?? DEFAULT_PREFERENCES,
          })
        : null;
      setPreferenceResult(preferencePlanning);
      const restored = preferencePlanning
        ? {
            ...preferencePlanning.planning,
            trip_options: reorderMultiCityOptions(
              preferencePlanning.planning,
              preferencePlanning.ranked_option_ids
            ),
          }
        : await planMultiCityJourney(request);
      setResponse(restored);
      const validSelected = scenario.selected_option_ids.filter((id) =>
        restored.trip_options.some((item) => item.multi_city_option_id === id)
      );
      setSelectedOptionIds(validSelected);
      setFocusedOptionId(validSelected[0] ?? null);
      if (scenario.selected_option_ids.length > 0 && validSelected.length === 0) {
        setSelectionMessage("Previously selected option is no longer available after recalculation.");
      } else {
        setSelectionMessage("");
      }

      if (restored.planning_status === "PARTIAL_SUCCESS") {
        setStatus("PARTIAL_SUCCESS");
      } else if (restored.trip_options.length === 0) {
        setStatus("EMPTY");
      } else {
        setStatus("SUCCESS");
      }

      const fingerprint = JSON.stringify({
        request,
        selectedOptionIds: [...validSelected].sort(),
        preferences: scenario.preferences ?? DEFAULT_PREFERENCES,
      });
      setRestoredFingerprint(fingerprint);
      setRestoredBaselineOptionId(validSelected[0] ?? null);
      setActiveSavedScenarioId(scenario.id);
      setActiveSavedScenarioName(scenario.name);
      setWorkspaceMessage("Multi-city decision restored and recalculated.");
    } catch (error) {
      setWorkspaceMessage(
        error instanceof Error ? error.message : "Unable to restore the saved decision."
      );
      setStatus("API_ERROR");
      setApiMessage("Unable to recalculate multi-city decision right now.");
    }
  };

  const onDiscardChanges = () => {
    if (activeSavedScenarioId) {
      void onRestoreScenario(activeSavedScenarioId);
    }
  };

  const onApplyRecoverySuggestion = async (suggestionId: string) => {
    if (!recoveryResult || !lastPlanRequest) {
      return;
    }
    const suggestion = recoveryResult.suggestions.find((item) => item.suggestion_id === suggestionId);
    if (!suggestion) {
      return;
    }

    const nextPreferences = suggestion.proposed_preferences;
    setPreferences(nextPreferences);
    setRecoveryResult(null);
    setWorkspaceMessage("Applied relaxation to planning. Recalculating options...");
    await runPreferencePlan(lastPlanRequest, nextPreferences);
  };

  const onResetRecoveryRequirements = async () => {
    if (!recoveryResult || !lastPlanRequest) {
      return;
    }

    const originalPreferences = recoveryResult.original_request.preference_profile;
    setPreferences(originalPreferences);
    setRecoveryResult(null);
    setWorkspaceMessage("Reset to original requirements. Recalculating options...");
    await runPreferencePlan(lastPlanRequest, originalPreferences);
  };

  const runPreferencePlan = async (
    payload: MultiCityTripRequest,
    profile: TravelPreferenceProfile
  ) => {
    try {
      setStatus("LOADING");
      setApiMessage("");
      const hasPreferences = hasActivePreferences(profile);
      const result = hasPreferences
        ? await planMultiCityJourneyWithPreferences({
            trip_request: payload,
            preferences: profile,
          })
        : null;
      setPreferenceResult(result);
      const planningResult = result
        ? {
            ...result.planning,
            trip_options: reorderMultiCityOptions(result.planning, result.ranked_option_ids),
          }
        : await planMultiCityJourney(payload);
      setResponse(planningResult);
      if (planningResult.planning_status === "PARTIAL_SUCCESS") {
        setStatus("PARTIAL_SUCCESS");
      } else if (planningResult.trip_options.length === 0) {
        setStatus("EMPTY");
      } else {
        setStatus("SUCCESS");
      }
    } catch (error) {
      setStatus("API_ERROR");
      setApiMessage(
        error instanceof ApiClientError
          ? error.message
          : "Unable to plan a multi-city journey right now."
      );
    }
  };

  return (
    <section className="surface-card" aria-labelledby="multi-city-planning-title">
      <h2 id="multi-city-planning-title">Multi-City Journey Planner</h2>
      <p className="section-intro">
        Build one coherent route across multiple cities, then find end-to-end options.
      </p>

      <form className="preview-form trip-intent-form" onSubmit={onSubmit} noValidate>
        <div className="field-group full">
          <h3 className="journey-heading">Journey legs</h3>
          <p className="status-note">
            Keep legs in travel order. Each next leg should begin where the previous leg ends.
          </p>
          <div className="journey-legs-list">
            {legs.map((leg, index) => (
              <article key={`leg-${index}`} className="journey-leg-card">
                <p className="status-note">Leg {index + 1}</p>
                <div className="journey-leg-grid">
                  <div className="field-group">
                    <label htmlFor={`leg-origin-${index}`}>Origin</label>
                    <input
                      id={`leg-origin-${index}`}
                      type="text"
                      value={leg.origin}
                      onChange={(event) =>
                        setLegs((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, origin: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor={`leg-destination-${index}`}>Destination</label>
                    <input
                      id={`leg-destination-${index}`}
                      type="text"
                      value={leg.destination}
                      onChange={(event) => {
                        const nextDestination = event.target.value;
                        setLegs((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, destination: nextDestination }
                              : item
                          )
                        );
                        setStays((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, destination: nextDestination }
                              : item
                          )
                        );
                      }}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor={`leg-date-${index}`}>Leg departure date</label>
                    <input
                      id={`leg-date-${index}`}
                      type="date"
                      value={leg.departureDate}
                      onChange={(event) =>
                        setLegs((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, departureDate: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => onRemoveStop(index)}
                  disabled={legs.length <= 2}
                  aria-label={`Remove leg ${index + 1}`}
                >
                  Remove stop
                </button>
              </article>
            ))}
          </div>
          <button type="button" className="secondary-button" onClick={onAddStop}>
            Add another stop
          </button>
        </div>

        <div className="field-group full">
          <h3 className="journey-heading">Destination stays</h3>
          <p className="status-note">
            Check-in and check-out should follow your leg dates so the journey stays chronological.
          </p>
          <div className="journey-stays-list">
            {stays.map((stay, index) => (
              <article key={`stay-${index}`} className="journey-leg-card">
                <p className="status-note">Stay {index + 1}</p>
                <div className="journey-leg-grid">
                  <div className="field-group">
                    <label htmlFor={`stay-destination-${index}`}>Destination</label>
                    <input
                      id={`stay-destination-${index}`}
                      type="text"
                      value={stay.destination}
                      onChange={(event) =>
                        setStays((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, destination: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor={`stay-checkin-${index}`}>Check-in</label>
                    <input
                      id={`stay-checkin-${index}`}
                      type="date"
                      value={stay.checkInDate}
                      onChange={(event) =>
                        setStays((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, checkInDate: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor={`stay-checkout-${index}`}>Check-out</label>
                    <input
                      id={`stay-checkout-${index}`}
                      type="date"
                      value={stay.checkOutDate}
                      onChange={(event) =>
                        setStays((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, checkOutDate: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="multi-city-travelers">Journey travelers</label>
          <input
            id="multi-city-travelers"
            type="number"
            min={1}
            max={9}
            value={travelers}
            onChange={(event) => setTravelers(event.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="multi-city-rooms">Journey rooms</label>
          <input
            id="multi-city-rooms"
            type="number"
            min={1}
            max={4}
            value={rooms}
            onChange={(event) => setRooms(event.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="multi-city-priority">Journey priority</label>
          <select
            id="multi-city-priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as MultiCityPriority)}
          >
            <option value="LOWEST_COST">Lowest Cost</option>
            <option value="BALANCED">Balanced</option>
            <option value="COMFORT">Comfort</option>
            <option value="BEST_VALUE">Best Value</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="multi-city-budget">Budget limit (optional, INR)</label>
          <input
            id="multi-city-budget"
            type="number"
            min={1}
            value={budgetLimit}
            onChange={(event) => setBudgetLimit(event.target.value)}
            placeholder="Optional"
          />
        </div>

        <TripPreferencePanel
          profile={preferences}
          onChange={setPreferences}
          idPrefix="multi-pref"
        />

        <IntentSummaryCard
          title="Your journey"
          coreLines={journeySummary}
          mustLines={preferenceSummary.must}
          preferLines={preferenceSummary.prefer}
          avoidLines={preferenceSummary.avoid}
        />

        <button type="submit" className="primary-button" disabled={status === "LOADING"}>
          {status === "LOADING" ? "Finding your options..." : "Find my options"}
        </button>
      </form>

      {status === "LOADING" ? (
        <p className="status-note" role="status">
          Roametry is validating leg order and dates, then preparing journey options.
        </p>
      ) : null}

      {status === "SUCCESS" && response ? (
        <>
          <div className="trip-action-row">
            <button type="button" className="secondary-button" onClick={() => onOpenSaveDialog("NEW")}>
              Save scenario
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => onOpenSaveDialog("UPDATE")}
              disabled={!activeSavedScenarioId}
            >
              Update saved scenario
            </button>
            <button
              type="button"
              className="destructive-button"
              onClick={onDiscardChanges}
              disabled={!modifiedFromSaved}
            >
              Discard changes
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={onBuildItinerary}
              disabled={!activeSavedScenarioId || selectedOptionIds.length === 0}
            >
              Build trip
            </button>
          </div>
          {!activeSavedScenarioId || selectedOptionIds.length === 0 ? (
            <p className="status-note" role="status">
              {!activeSavedScenarioId && selectedOptionIds.length === 0
                ? "Next step: choose an option, save this journey, then build it."
                : !activeSavedScenarioId
                  ? "Next step: save this journey, then build it."
                  : "Next step: choose an option to build this journey."}
            </p>
          ) : null}
          {activeSavedScenarioId ? (
            <p className="status-note" role="status">
              Saved: {activeSavedScenarioName || "Scenario"} • Current: {modifiedFromSaved ? "Modified" : "Unchanged"}
            </p>
          ) : null}
          <MultiCityResults
            response={response}
            selectedOptionIds={selectedOptionIds}
            focusedOptionId={focusedOptionId}
            onFocusOption={setFocusedOptionId}
            onToggleSelection={onToggleSelection}
            selectionMessage={selectionMessage}
            evaluationMap={evaluationMap}
            hasPersonalization={hasActivePreferences(preferences)}
            summaryMessage={preferenceResult?.summary.message ?? ""}
            baselineContext={currentBaselineContext}
          />
          {activeItinerary ? (
            <ItineraryBuilderPanel
              itinerary={activeItinerary}
              onStatusChange={onUpdateItineraryStatus}
              onDelete={onDeleteItinerary}
            />
          ) : null}
        </>
      ) : null}

      {status === "PARTIAL_SUCCESS" && response ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>Partial multi-city results</h3>
          <p>Some legs or stays returned no usable results, so complete journeys are limited.</p>
          <ul>
            {response.domain_outcomes.map((item) => (
              <li key={`${item.scope}-${item.sequence}-${item.domain}`}>
                {item.scope} {item.sequence} ({item.domain}): {item.message}
              </li>
            ))}
          </ul>
          <p className="status-note">What to try next: adjust leg order, dates, or stay windows and plan again.</p>
          <p className="status-note">Decision summary is partially available and only includes verified metrics.</p>
        </section>
      ) : null}

      {status === "EMPTY" && response ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>No complete journey options found</h3>
          <p>At least one leg or stay has no compatible options under the current request.</p>
          {preferenceResult?.summary.elimination_reasons?.[0] ? (
            <p>Most restrictive requirement: {preferenceResult.summary.elimination_reasons[0]}</p>
          ) : null}
          {preferenceResult?.summary.relaxation_hints?.[0] ? (
            <p>What changes if relaxed: {preferenceResult.summary.relaxation_hints[0]}</p>
          ) : null}
          <p>What to change: shift dates, update route sequence, or relax must-have limits.</p>
          <ul>
            {response.domain_outcomes.map((item) => (
              <li key={`${item.scope}-${item.sequence}-${item.domain}`}>
                {item.scope} {item.sequence} ({item.domain}): {item.message}
              </li>
            ))}
          </ul>
          <p className="status-note">Decision summary is not available yet.</p>
        </section>
      ) : null}

      {recoveryResult ? (
        <ConstraintRecoveryPanel
          recovery={recoveryResult}
          onApplySuggestion={(suggestionId) => {
            void onApplyRecoverySuggestion(suggestionId);
          }}
          onResetToOriginal={() => {
            void onResetRecoveryRequirements();
          }}
        />
      ) : null}

      {status === "VALIDATION_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Please fix your journey details</h3>
          <p>Your journey inputs are preserved. Update the invalid fields and try again.</p>
          <ul>
            {validationMessages.map((item) => (
              <li key={`${item.field}-${item.code}`}>{item.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "API_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Multi-city planning is unavailable</h3>
          <p>{apiMessage || "Please retry in a moment."}</p>
          <p className="status-note">Your journey inputs remain on this form.</p>
        </section>
      ) : null}

      {Object.keys(messageMap).length > 0 ? (
        <p className="status-note" role="status">
          Validation issues were found in your multi-city request.
        </p>
      ) : null}

      {workspaceMessage ? (
        <p className="status-note" role="status">
          {workspaceMessage}
        </p>
      ) : null}

      <SaveScenarioDialog
        open={saveDialogOpen}
        mode={saveDialogMode}
        defaultName={saveDialogDefaultName}
        errorMessage={saveDialogError}
        onCancel={() => {
          setSaveDialogOpen(false);
          setSaveDialogError("");
        }}
        onConfirm={onConfirmSaveScenario}
      />
    </section>
  );
}

function MultiCityResults({
  response,
  selectedOptionIds,
  focusedOptionId,
  onFocusOption,
  onToggleSelection,
  selectionMessage,
  evaluationMap,
  hasPersonalization,
  summaryMessage,
  baselineContext,
}: {
  response: MultiCityPlanningResponse;
  selectedOptionIds: string[];
  focusedOptionId: string | null;
  onFocusOption: (optionId: string) => void;
  onToggleSelection: (optionId: string) => void;
  selectionMessage: string;
  evaluationMap: Map<string, ConstraintAwareDecisionFit>;
  hasPersonalization: boolean;
  summaryMessage: string;
  baselineContext: DecisionBriefBaselineContext | null;
}) {
  const selectedId = focusedOptionId ?? selectedOptionIds[selectedOptionIds.length - 1] ?? null;
  const brief = buildMultiCityDecisionBrief(response, evaluationMap, selectedId, baselineContext);

  return (
    <section className="trip-results" aria-live="polite">
      <DecisionBriefPanel brief={brief} title="Multi-city decision brief" />
      <p className="status-note">
        {response.metadata.option_count} journey option(s). Bounded by top {response.metadata.max_flights_per_leg} flights per leg and top {response.metadata.max_hotels_per_stay} hotels per stay.
      </p>
      <p className="status-note">Selected for compare: {selectedOptionIds.length} / {MAX_COMPARE_SELECTION}</p>
      <p className="status-note">
        {hasPersonalization
          ? "Based on what you told us, this ranking reflects your active preferences and must-have limits."
          : "Set preferences to personalize ranking and explanation."}
      </p>
      <p className="source-badge" role="status">
        Demo travel data: {response.source.source_mode}
      </p>
      {summaryMessage ? <p className="status-note">{summaryMessage}</p> : null}
      {selectionMessage ? <p className="field-error" role="status">{selectionMessage}</p> : null}

      {response.trip_options.map((option) => (
        <article key={option.multi_city_option_id} className="result-card trip-option-card">
          <p className="status-note result-recommendation-label">{option.fit_summary.label}</p>
          {evaluationMap.get(option.multi_city_option_id) ? (
            <p className="status-note">
              {evaluationMap.get(option.multi_city_option_id)?.eligible
                ? "Best match"
                : "Constraint mismatch"}
              {" - Score "}
              {evaluationMap.get(option.multi_city_option_id)?.score}/100
            </p>
          ) : null}
          <div className="trip-option-header">
            <h3>{selectedId === option.multi_city_option_id ? "Current recommendation focus" : "Journey option"}</h3>
            <p className="price-tag">
              INR {Math.round(option.pricing_summary.estimated_trip_total).toLocaleString()}
            </p>
          </div>
          <p className="status-note">
            {option.legs.reduce((total, leg) => total + leg.flight.stops, 0)} stop(s) · {option.legs.length} leg(s) · {option.stays.length} stay(s)
          </p>
          <div className="trip-option-actions">
            <button
              type="button"
              className="secondary-button"
              aria-pressed={selectedOptionIds.includes(option.multi_city_option_id)}
              onClick={() => onToggleSelection(option.multi_city_option_id)}
            >
              {selectedOptionIds.includes(option.multi_city_option_id)
                ? "Selected for compare"
                : "Select for compare"}
            </button>
            <button
              type="button"
              className="secondary-button"
              aria-pressed={selectedId === option.multi_city_option_id}
              onClick={() => onFocusOption(option.multi_city_option_id)}
            >
              {selectedId === option.multi_city_option_id ? "Chosen" : "Choose"}
            </button>
          </div>
          <p>{option.route}</p>
          <div className="trip-option-grid">
            <div>
              <h4>Transportation</h4>
              <p>INR {Math.round(option.pricing_summary.flight_total).toLocaleString()}</p>
              <p>{option.legs.length} leg(s)</p>
            </div>
            <div>
              <h4>Accommodation</h4>
              <p>INR {Math.round(option.pricing_summary.hotel_total).toLocaleString()}</p>
              <p>{option.stays.length} stay(s)</p>
            </div>
          </div>
          <details>
            <summary>Journey details</summary>
            <ul>
              {option.legs.map((leg) => (
                <li key={`${option.multi_city_option_id}-leg-${leg.sequence}`}>
                  Leg {leg.sequence}: {leg.origin_airport_code} - {leg.destination_airport_code} | {leg.flight.airline.name} {leg.flight.flight_number} | {leg.flight.duration_text} | {leg.flight.stops} stop(s)
                </li>
              ))}
            </ul>
            <ul>
              {option.stays.map((stay) => (
                <li key={`${option.multi_city_option_id}-stay-${stay.sequence}`}>
                  Stay {stay.sequence}: {stay.destination_city} | {stay.hotel.property_name} | {stay.check_in_date} to {stay.check_out_date}
                </li>
              ))}
            </ul>
          </details>
          <p className="status-note">Why</p>
          <ul>
            {option.explanation.slice(0, 2).map((line) => (
              <li key={`${option.multi_city_option_id}-${line}`}>{line}</li>
            ))}
          </ul>
          {evaluationMap.get(option.multi_city_option_id)?.tradeoffs.length ? (
            <>
              <p className="status-note">Trade-off</p>
              <ul>
                {evaluationMap
                  .get(option.multi_city_option_id)
                  ?.tradeoffs.map((line) => (
                    <li key={`${option.multi_city_option_id}-${line}`}>{line}</li>
                  ))}
              </ul>
            </>
          ) : null}
          <p className="status-note">Provenance: {option.source.trip_source_mode}</p>
        </article>
      ))}
    </section>
  );
}

function IntentSummaryCard({
  title,
  coreLines,
  mustLines,
  preferLines,
  avoidLines,
}: {
  title: string;
  coreLines: string[];
  mustLines: string[];
  preferLines: string[];
  avoidLines: string[];
}) {
  const hasSignal =
    coreLines.length > 0 || mustLines.length > 0 || preferLines.length > 0 || avoidLines.length > 0;

  if (!hasSignal) {
    return null;
  }

  return (
    <section className="intent-summary" aria-live="polite" aria-label={`${title} summary`}>
      <h3>{title}</h3>
      {coreLines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {mustLines.length > 0 ? <p>Must: {mustLines.join(", ")}</p> : null}
      {preferLines.length > 0 ? <p>Prefer: {preferLines.join(", ")}</p> : null}
      {avoidLines.length > 0 ? <p>Avoid: {avoidLines.join(", ")}</p> : null}
    </section>
  );
}

function suggestedScenarioName(legs: MultiCityTripRequest["legs"]): string {
  if (legs.length === 0) {
    return "Journey - Balanced";
  }
  const first = normalizeScenarioName(legs[0].origin) || "Start";
  const last = normalizeScenarioName(legs[legs.length - 1].destination) || "Trip";
  return `${first} to ${last} - Multi-City`;
}

function buildMultiCitySnapshot(
  response: MultiCityPlanningResponse
): SaveScenarioInput["snapshot"] {
  const best = response.trip_options[0];
  const routeSummary = best?.route ?? null;
  const legCount = best?.legs.length ?? response.request.legs.length;
  const stayCount = best?.stays.length ?? response.request.stays.length;

  if (!best) {
    return {
      best_trip_option_id: null,
      estimated_trip_total: null,
      flight_total: null,
      hotel_total: null,
      duration_minutes: null,
      stops: null,
      fit_label: null,
      currency: "INR",
      route_summary: routeSummary,
      leg_count: legCount,
      stay_count: stayCount,
    };
  }

  return {
    best_trip_option_id: best.multi_city_option_id,
    estimated_trip_total: best.pricing_summary.estimated_trip_total,
    flight_total: best.pricing_summary.flight_total,
    hotel_total: best.pricing_summary.hotel_total,
    duration_minutes: best.legs.reduce(
      (total, leg) => total + leg.flight.duration_minutes,
      0
    ),
    stops: best.legs.reduce((total, leg) => total + leg.flight.stops, 0),
    fit_label: best.fit_summary.label,
    currency: best.pricing_summary.currency,
    route_summary: routeSummary,
    leg_count: legCount,
    stay_count: stayCount,
  };
}

function reorderMultiCityOptions(
  response: MultiCityPlanningResponse,
  rankedOptionIds: string[]
): MultiCityPlanningResponse["trip_options"] {
  if (rankedOptionIds.length === 0) {
    return response.trip_options;
  }

  const lookup = new Map(
    response.trip_options.map((item) => [item.multi_city_option_id, item])
  );
  const ranked = rankedOptionIds
    .map((id) => lookup.get(id))
    .filter((item): item is MultiCityPlanningResponse["trip_options"][number] => Boolean(item));
  const remaining = response.trip_options.filter(
    (item) => !rankedOptionIds.includes(item.multi_city_option_id)
  );
  return [...ranked, ...remaining];
}

function hasHardConstraints(profile: TravelPreferenceProfile): boolean {
  const hard = profile.hard_constraints;
  return (
    hard.maximum_budget_inr !== null ||
    hard.maximum_flight_stops !== null ||
    hard.maximum_hotel_nightly_price !== null ||
    hard.minimum_hotel_rating !== null ||
    hard.maximum_flight_duration_minutes !== null ||
    hard.maximum_rooms !== null
  );
}
