import { FormEvent, useEffect, useMemo, useState } from "react";

import { ApiClientError, ValidationApiError } from "../../services/apiClient";
import { searchDestinationActivities } from "../../services/destinationActivityApi";
import { isRealDataModeEnabled } from "../../services/config";
import { evaluateConstraintRecovery } from "../../services/tripRecoveryApi";
import {
  evaluateTripScenario,
  planTrip,
  planTripWithPreferences,
} from "../../services/tripPlanningApi";
import { fetchWeatherContext } from "../../services/weatherContextApi";
import type { DestinationActivityResponse, DestinationRecord } from "../../types/destinations";
import type { ValidationMessage } from "../../types/planning";
import type {
  ScenarioPriority,
  ConstraintAwareDecisionFit,
  ConstraintRecoveryResponse,
  ConstraintAwareTripPlanningResponse,
  TripOption,
  TripPlanningRequest,
  TripPlanningResponse,
  TripScenarioAdjustments,
  TripScenarioRequest,
  TripScenarioResponse,
  TravelPreferenceProfile,
  WeatherContextRequest,
  WeatherContextResponse,
} from "../../types/trips";
import { TripPreferencePanel } from "../tripPreferences/TripPreferencePanel";
import {
  DEFAULT_PREFERENCES,
  hasActivePreferences,
} from "../tripPreferences/preferenceProfile";
import { summarizePreferences } from "../tripPreferences/preferenceSummary";
import { SaveScenarioDialog } from "../decisionWorkspace/SaveScenarioDialog";
import { ConstraintRecoveryPanel } from "../tripRecovery/ConstraintRecoveryPanel";
import { DecisionBriefPanel } from "../decisionBrief/DecisionBriefPanel";
import {
  buildSingleTripDecisionBrief,
  type DecisionBriefBaselineContext,
} from "../decisionBrief/decisionBrief";
import { ItineraryBuilderPanel } from "../itineraryBuilder/ItineraryBuilderPanel";
import { buildSingleTripItinerary } from "../itineraryBuilder/itineraryBuilder";
import {
  LocalItineraryRepository,
  ItineraryRepositoryError,
} from "../itineraryBuilder/localItineraryRepository";
import type { SavedItineraryDefinition } from "../itineraryBuilder/types";

import { LocalDecisionWorkspaceRepository } from "../decisionWorkspace/localDecisionWorkspaceRepository";
import { type DecisionWorkspaceRepository } from "../decisionWorkspace/scenarioRepository";
import { normalizeScenarioName } from "../decisionWorkspace/scenarioValidation";
import {
  isSingleTripScenario,
  type SaveScenarioInput,
  type SavedScenarioDefinition,
} from "../decisionWorkspace/types";

type FormState = {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  travelers: string;
  rooms: string;
};

type UiStatus =
  | "IDLE"
  | "LOADING"
  | "SUCCESS"
  | "PARTIAL_SUCCESS"
  | "EMPTY"
  | "VALIDATION_ERROR"
  | "API_ERROR";

type ScenarioUiStatus = "IDLE" | "LOADING" | "SUCCESS" | "EMPTY" | "API_ERROR";
type WeatherUiStatus = "IDLE" | "LOADING" | "SUCCESS" | "UNAVAILABLE" | "API_ERROR";

type ScenarioFormState = {
  travelers: string;
  rooms: string;
  budgetLimit: string;
  priority: ScenarioPriority;
};

type SaveDialogMode = "NEW" | "UPDATE";

const initialState: FormState = {
  origin: "HYD",
  destination: "GOI",
  departureDate: "",
  returnDate: "",
  travelers: "2",
  rooms: "1",
};

const initialScenarioState: ScenarioFormState = {
  travelers: "",
  rooms: "",
  budgetLimit: "",
  priority: "BALANCED",
};

const MAX_COMPARE_SELECTION = 3;

type TripPlanningFormProps = {
  restoreScenarioRequestId?: string | null;
  onRestoreScenarioRequestHandled?: () => void;
  workspaceSyncToken?: number;
  onWorkspaceChanged?: () => void;
  onDecisionStateChange?: (state: {
    journeyKind: "SINGLE_TRIP";
    activeScenarioId: string | null;
    modified: boolean;
  }) => void;
  prefillDestination?: DestinationRecord | null;
  startDraft?: {
    origin: string;
    destination: string;
    departureDate: string;
    returnDate: string;
    travelers: string;
  } | null;
  onStartDraftHandled?: () => void;
};

export function TripPlanningForm({
  restoreScenarioRequestId = null,
  onRestoreScenarioRequestHandled,
  workspaceSyncToken,
  onWorkspaceChanged,
  onDecisionStateChange,
  prefillDestination = null,
  startDraft = null,
  onStartDraftHandled,
}: TripPlanningFormProps = {}) {
  const [form, setForm] = useState<FormState>(initialState);
  const [status, setStatus] = useState<UiStatus>("IDLE");
  const [response, setResponse] = useState<TripPlanningResponse | null>(null);
  const [selectedDestinationContext, setSelectedDestinationContext] =
    useState<DestinationRecord | null>(prefillDestination);
  const [activityContext, setActivityContext] =
    useState<DestinationActivityResponse | null>(null);
  const [validationMessages, setValidationMessages] = useState<ValidationMessage[]>([]);
  const [apiMessage, setApiMessage] = useState("");
  const [lastPlanRequest, setLastPlanRequest] = useState<TripPlanningRequest | null>(null);
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [focusedOptionId, setFocusedOptionId] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [selectionMessage, setSelectionMessage] = useState("");
  const [preferences, setPreferences] = useState<TravelPreferenceProfile>(DEFAULT_PREFERENCES);
  const [preferenceResult, setPreferenceResult] =
    useState<ConstraintAwareTripPlanningResponse | null>(null);
  const [recoveryResult, setRecoveryResult] = useState<ConstraintRecoveryResponse | null>(null);
  const [weatherStatus, setWeatherStatus] = useState<WeatherUiStatus>("IDLE");
  const [weatherContext, setWeatherContext] = useState<WeatherContextResponse | null>(null);
  const [weatherMessage, setWeatherMessage] = useState("");
  const [lastWeatherRequest, setLastWeatherRequest] =
    useState<WeatherContextRequest | null>(null);

  const [scenarioForm, setScenarioForm] = useState<ScenarioFormState>(initialScenarioState);
  const [scenarioStatus, setScenarioStatus] = useState<ScenarioUiStatus>("IDLE");
  const [scenarioMessage, setScenarioMessage] = useState("");
  const [scenarioResult, setScenarioResult] = useState<TripScenarioResponse | null>(null);
  const [lastScenarioKey, setLastScenarioKey] = useState("");

  const [workspaceMessage, setWorkspaceMessage] = useState("");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveDialogMode, setSaveDialogMode] = useState<SaveDialogMode>("NEW");
  const [saveDialogError, setSaveDialogError] = useState("");
  const [saveDialogDefaultName, setSaveDialogDefaultName] = useState("");
  const [activeSavedScenarioId, setActiveSavedScenarioId] = useState<string | null>(null);
  const [activeSavedScenarioName, setActiveSavedScenarioName] = useState("");
  const [restoredFingerprint, setRestoredFingerprint] = useState<string>("");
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

  const isLoading = status === "LOADING";
  const preferenceSummary = useMemo(() => summarizePreferences(preferences), [preferences]);

  const messageMap = useMemo(() => {
    return validationMessages.reduce<Record<string, string>>((acc, message) => {
      if (!acc[message.field]) {
        acc[message.field] = message.message;
      }
      return acc;
    }, {});
  }, [validationMessages]);

  const tripSummary = useMemo(() => {
    const lines: string[] = [];
    const origin = form.origin.trim();
    const destination = form.destination.trim();
    const departureDate = form.departureDate.trim();
    const returnDate = form.returnDate.trim();

    if (origin && destination) {
      lines.push(`${origin} -> ${destination}`);
    }
    if (departureDate && returnDate) {
      lines.push(`${departureDate} -> ${returnDate}`);
    }
    if (form.travelers.trim()) {
      lines.push(`${form.travelers.trim()} traveler(s)`);
    }
    if (form.rooms.trim()) {
      lines.push(`${form.rooms.trim()} room(s)`);
    }
    lines.push("Trip type: round trip");

    return lines;
  }, [form.departureDate, form.destination, form.origin, form.returnDate, form.rooms, form.travelers]);

  useEffect(() => {
    if (!restoreScenarioRequestId) {
      return;
    }

    void onRestoreScenario(restoreScenarioRequestId).finally(() => {
      onRestoreScenarioRequestHandled?.();
    });
  }, [restoreScenarioRequestId]);

  useEffect(() => {
    if (!prefillDestination) {
      return;
    }

    const preferredName =
      prefillDestination.city_or_locality
      || prefillDestination.name
      || prefillDestination.canonical_display_name;
    setForm((current) => ({
      ...current,
      destination: preferredName,
    }));
    setSelectedDestinationContext(prefillDestination);
    setWorkspaceMessage(
      `Destination selected from discovery: ${prefillDestination.name}. Source: ${prefillDestination.source}.`
    );
  }, [prefillDestination]);

  useEffect(() => {
    if (!startDraft) {
      return;
    }

    setForm((current) => ({
      ...current,
      origin: startDraft.origin.trim() || current.origin,
      destination: startDraft.destination.trim() || current.destination,
      departureDate: startDraft.departureDate.trim(),
      returnDate: startDraft.returnDate.trim(),
      travelers: startDraft.travelers.trim() || current.travelers,
    }));
    setSelectedDestinationContext(null);
    setWorkspaceMessage("Planning starter loaded from Home. Review details and select Find my options.");
    onStartDraftHandled?.();
  }, [onStartDraftHandled, startDraft]);

  useEffect(() => {
    if (!workspaceSyncToken || !activeSavedScenarioId) {
      return;
    }
    const record = repository.get(activeSavedScenarioId);
    if (!record || !isSingleTripScenario(record)) {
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

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("LOADING");
    setValidationMessages([]);
    setApiMessage("");
    setResponse(null);
    setSelectedOptionIds([]);
    setFocusedOptionId(null);
    setCompareOpen(false);
    setSelectionMessage("");
    setScenarioForm(initialScenarioState);
    setScenarioStatus("IDLE");
    setScenarioMessage("");
    setScenarioResult(null);
    setLastScenarioKey("");
    setActiveSavedScenarioId(null);
    setActiveSavedScenarioName("");
    setRestoredFingerprint("");
    setRestoredBaselineOptionId(null);
    setPreferenceResult(null);
    setRecoveryResult(null);
    setWeatherStatus("IDLE");
    setWeatherContext(null);
    setWeatherMessage("");
    setLastWeatherRequest(null);

    const payload: TripPlanningRequest = {
      origin: form.origin,
      destination: form.destination,
      departure_date: form.departureDate,
      return_date: form.returnDate,
      travelers: Number(form.travelers),
      rooms: Number(form.rooms),
      trip_type: "ROUND_TRIP",
    };

    try {
      const preferencePayload = {
        trip_request: payload,
        preferences,
      };

      const hasPreferences = hasActivePreferences(preferences);
      const result = hasPreferences
        ? await planTripWithPreferences(preferencePayload)
        : null;

      const planningResult = result ? result.planning : await planTrip(payload);
      setPreferenceResult(result);
      const rankedOptions = reorderTripOptions(
        planningResult,
        result?.ranked_option_ids ?? []
      );
      const mergedPlanning = {
        ...planningResult,
        trip_options: rankedOptions,
      };
      setResponse(mergedPlanning);
      setLastPlanRequest(payload);

      if (isRealDataModeEnabled()) {
        const weatherRequest: WeatherContextRequest = {
          destination_city: planningResult.request.destination_city,
          departure_date: planningResult.request.departure_date,
          return_date: planningResult.request.return_date,
        };
        setLastWeatherRequest(weatherRequest);
        void loadWeatherContext(weatherRequest);
      }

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
          journey_kind: "SINGLE_TRIP",
          base_request: payload,
          multi_city_request: null,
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
          : "Unable to build trip options right now."
      );
      setStatus("API_ERROR");
    }
  };

  const currentResult = scenarioResult?.adjusted ?? response;

  const currentAdjustments = useMemo(
    () =>
      scenarioResult?.scenario ?? {
        travelers: scenarioForm.travelers ? Number(scenarioForm.travelers) : null,
        rooms: scenarioForm.rooms ? Number(scenarioForm.rooms) : null,
        budget_limit: scenarioForm.budgetLimit ? Number(scenarioForm.budgetLimit) : null,
        priority: scenarioForm.priority,
      },
    [scenarioForm, scenarioResult]
  );

  const currentFingerprint = useMemo(() => {
    if (!lastPlanRequest) {
      return "";
    }
    return buildContextFingerprint(
      lastPlanRequest,
      currentAdjustments,
      selectedOptionIds,
      preferences
    );
  }, [lastPlanRequest, currentAdjustments, preferences, selectedOptionIds]);

  useEffect(() => {
    const modified =
      Boolean(activeSavedScenarioId) &&
      Boolean(restoredFingerprint) &&
      currentFingerprint !== restoredFingerprint;

    onDecisionStateChange?.({
      journeyKind: "SINGLE_TRIP",
      activeScenarioId: activeSavedScenarioId,
      modified,
    });
  }, [activeSavedScenarioId, currentFingerprint, onDecisionStateChange, restoredFingerprint]);

  const modifiedFromSaved =
    Boolean(activeSavedScenarioId) &&
    Boolean(restoredFingerprint) &&
    currentFingerprint !== restoredFingerprint;

  const selectedOriginalOptions = useMemo(() => {
    if (!response) {
      return [];
    }
    const lookup = new Map(response.trip_options.map((item) => [item.trip_option_id, item]));
    return selectedOptionIds
      .map((id) => lookup.get(id))
      .filter((item): item is TripOption => Boolean(item));
  }, [response, selectedOptionIds]);

  const evaluationMap = useMemo(() => {
    const entries = preferenceResult?.evaluated_options ?? [];
    return new Map(entries.map((item) => [item.trip_option_id, item.decision_fit]));
  }, [preferenceResult]);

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

  const onApplyScenario = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lastPlanRequest || selectedOptionIds.length === 0) {
      setSelectionMessage("Select at least one trip option to run a scenario.");
      return;
    }

    const payload: TripScenarioRequest = {
      base_request: lastPlanRequest,
      selected_option_ids: selectedOptionIds,
      scenario: {
        travelers: scenarioForm.travelers ? Number(scenarioForm.travelers) : null,
        rooms: scenarioForm.rooms ? Number(scenarioForm.rooms) : null,
        budget_limit: scenarioForm.budgetLimit ? Number(scenarioForm.budgetLimit) : null,
        priority: scenarioForm.priority,
      },
    };

    const requestKey = JSON.stringify(payload);
    if (requestKey === lastScenarioKey) {
      setScenarioMessage("Scenario inputs are unchanged; results are already up to date.");
      return;
    }

    try {
      setScenarioStatus("LOADING");
      setScenarioMessage("");
      const result = await evaluateTripScenario(payload);
      setScenarioResult(result);
      setLastScenarioKey(requestKey);
      setScenarioStatus(result.adjusted.trip_options.length > 0 ? "SUCCESS" : "EMPTY");
    } catch (error) {
      setScenarioStatus("API_ERROR");
      setScenarioMessage(
        error instanceof ApiClientError
          ? error.message
          : "Unable to recalculate scenario right now."
      );
    }
  };

  const currentBaselineContext: DecisionBriefBaselineContext | null =
    restoredBaselineOptionId
      ? {
          journey_kind: "SINGLE_TRIP",
          option_id: restoredBaselineOptionId,
          source_label: activeSavedScenarioName
            ? `Saved scenario baseline: ${activeSavedScenarioName}`
            : "Saved scenario baseline",
        }
      : selectedOptionIds.length > 1
        ? {
            journey_kind: "SINGLE_TRIP",
            option_id: selectedOptionIds[0],
            source_label: "Current comparison baseline",
          }
        : null;

  const onBuildItinerary = () => {
    if (!currentResult || !activeSavedScenarioId) {
      setWorkspaceMessage("Save this scenario before building an itinerary.");
      return;
    }

    const selectedId =
      focusedOptionId ?? selectedOptionIds[selectedOptionIds.length - 1] ?? null;
    if (!selectedId) {
      setWorkspaceMessage("Choose a trip option before building your itinerary.");
      return;
    }

    const selectedOption = currentResult.trip_options.find(
      (item) => item.trip_option_id === selectedId
    );
    if (!selectedOption) {
      setWorkspaceMessage(
        "Selected option is unavailable after recalculation. Choose an available option and try again."
      );
      return;
    }

    try {
      const brief = buildSingleTripDecisionBrief(
        currentResult,
        evaluationMap,
        selectedId,
        currentBaselineContext
      );
      const draft = buildSingleTripItinerary({
        scenarioId: activeSavedScenarioId,
        scenarioName: activeSavedScenarioName || "Trip itinerary",
        response: currentResult,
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
          ? "Trip itinerary updated from your latest chosen option."
          : "Trip itinerary created."
      );
    } catch (error) {
      setWorkspaceMessage(
        error instanceof ItineraryRepositoryError
          ? error.message
          : "Unable to build itinerary right now."
      );
    }
  };

  const loadWeatherContext = async (request: WeatherContextRequest) => {
    setWeatherStatus("LOADING");
    setWeatherMessage("");
    setWeatherContext(null);

    try {
      const result = await fetchWeatherContext(request);
      setWeatherContext(result);
      setWeatherMessage(result.message);
      setWeatherStatus(
        result.provenance.data_status === "UNAVAILABLE" ? "UNAVAILABLE" : "SUCCESS"
      );
    } catch (error) {
      setWeatherStatus("API_ERROR");
      setWeatherMessage(
        error instanceof ApiClientError
          ? error.message
          : "Unable to load weather context right now."
      );
    }
  };

  const onRetryWeatherContext = () => {
    if (!lastWeatherRequest) {
      return;
    }
    void loadWeatherContext(lastWeatherRequest);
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

  const onResetScenario = () => {
    setScenarioForm(initialScenarioState);
    setScenarioStatus("IDLE");
    setScenarioMessage("");
    setScenarioResult(null);
    setLastScenarioKey("");
  };

  const onOpenSaveDialog = (mode: SaveDialogMode) => {
    if (!lastPlanRequest || !currentResult) {
      setWorkspaceMessage("Plan a trip before saving a scenario.");
      return;
    }
    const priority = currentAdjustments.priority;
    setSaveDialogMode(mode);
    setSaveDialogError("");
    setSaveDialogDefaultName(
      mode === "UPDATE" && activeSavedScenarioName
        ? activeSavedScenarioName
        : suggestedScenarioName(
            lastPlanRequest.destination,
            priority
          )
    );
    setSaveDialogOpen(true);
  };

  const onConfirmSaveScenario = (name: string) => {
    if (!lastPlanRequest || !currentResult) {
      return;
    }

    const input: SaveScenarioInput = {
      name,
      journey_kind: "SINGLE_TRIP",
      base_request: lastPlanRequest,
      scenario: currentAdjustments,
      selected_option_ids: selectedOptionIds,
      snapshot: buildScenarioSnapshot(currentResult),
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
      const fingerprint = buildContextFingerprint(
        stored.base_request,
        stored.scenario,
        stored.selected_option_ids,
        stored.preferences ?? DEFAULT_PREFERENCES
      );
      setRestoredFingerprint(fingerprint);
      setRestoredBaselineOptionId(stored.selected_option_ids[0] ?? null);
      setWorkspaceMessage(
        saveDialogMode === "UPDATE"
          ? "Saved scenario updated successfully."
          : "Scenario saved to your Decision Workspace."
      );
      setSaveDialogOpen(false);
    } catch (error) {
      setSaveDialogError(
        error instanceof Error ? error.message : "Unable to save scenario."
      );
    }
  };

  const onRestoreScenario = async (scenarioId: string) => {
    try {
      const scenario = repository.get(scenarioId);
      if (!scenario) {
        setWorkspaceMessage("Saved scenario not found.");
        return;
      }

      if (!isSingleTripScenario(scenario)) {
        setWorkspaceMessage("This decision belongs to Multi-City Journey Planner. Restore it there.");
        return;
      }

      setWorkspaceMessage("");
      setStatus("LOADING");
      setActivityContext(null);
      setForm({
        origin: scenario.base_request.origin,
        destination: scenario.base_request.destination,
        departureDate: scenario.base_request.departure_date,
        returnDate: scenario.base_request.return_date,
        travelers: String(scenario.base_request.travelers),
        rooms: String(scenario.base_request.rooms),
      });
      setScenarioForm({
        travelers:
          scenario.scenario.travelers !== null
            ? String(scenario.scenario.travelers)
            : "",
        rooms: scenario.scenario.rooms !== null ? String(scenario.scenario.rooms) : "",
        budgetLimit:
          scenario.scenario.budget_limit !== null
            ? String(scenario.scenario.budget_limit)
            : "",
        priority: scenario.scenario.priority,
      });
      setSelectedOptionIds(scenario.selected_option_ids);
      setFocusedOptionId(scenario.selected_option_ids[0] ?? null);
      setPreferences(scenario.preferences ?? DEFAULT_PREFERENCES);
      setLastPlanRequest(scenario.base_request);

      const hasPreferences = hasActivePreferences(
        scenario.preferences ?? DEFAULT_PREFERENCES
      );
      const preferencePlanning = hasPreferences
        ? await planTripWithPreferences({
            trip_request: scenario.base_request,
            preferences: scenario.preferences ?? DEFAULT_PREFERENCES,
          })
        : null;
      const planResult = preferencePlanning
        ? {
            ...preferencePlanning.planning,
            trip_options: reorderTripOptions(
              preferencePlanning.planning,
              preferencePlanning.ranked_option_ids
            ),
          }
        : await planTrip(scenario.base_request);
      setPreferenceResult(preferencePlanning);
      setResponse(planResult);
      setScenarioResult(null);
      setScenarioStatus("IDLE");
      setLastScenarioKey("");
      setStatus(planResult.trip_options.length > 0 ? "SUCCESS" : "EMPTY");

      const availableOptionIds = new Set(
        planResult.trip_options.map((item) => item.trip_option_id)
      );
      const reconciledSelectedIds = scenario.selected_option_ids.filter((id) =>
        availableOptionIds.has(id)
      );
      const unavailableSelections =
        scenario.selected_option_ids.length - reconciledSelectedIds.length;

      if (unavailableSelections > 0) {
        setSelectionMessage(
          unavailableSelections === 1
            ? "A previously selected option is no longer available after recalculation."
            : `${unavailableSelections} previously selected options are no longer available after recalculation.`
        );
      } else {
        setSelectionMessage("");
      }

      let restoredSelectedIds = reconciledSelectedIds;

      const hasScenarioOverrides =
        scenario.scenario.travelers !== null ||
        scenario.scenario.rooms !== null ||
        scenario.scenario.budget_limit !== null ||
        scenario.scenario.priority !== "BALANCED";

      if (hasScenarioOverrides || reconciledSelectedIds.length > 0) {
        const fallbackIds =
          reconciledSelectedIds.length > 0
            ? reconciledSelectedIds
            : planResult.trip_options.slice(0, 1).map((item) => item.trip_option_id);

        if (fallbackIds.length > 0) {
          const scenarioPayload: TripScenarioRequest = {
            base_request: scenario.base_request,
            selected_option_ids: fallbackIds,
            scenario: scenario.scenario,
          };
          const restoredScenario = await evaluateTripScenario(scenarioPayload);
          setScenarioResult(restoredScenario);
          setScenarioStatus(
            restoredScenario.adjusted.trip_options.length > 0 ? "SUCCESS" : "EMPTY"
          );
          setLastScenarioKey(JSON.stringify(scenarioPayload));
          restoredSelectedIds = fallbackIds;
        }
      }

      setSelectedOptionIds(restoredSelectedIds);
      setFocusedOptionId(restoredSelectedIds[0] ?? null);
      setRestoredBaselineOptionId(restoredSelectedIds[0] ?? null);

      const fingerprint = buildContextFingerprint(
        scenario.base_request,
        scenario.scenario,
        restoredSelectedIds,
        scenario.preferences ?? DEFAULT_PREFERENCES
      );
      setRestoredFingerprint(fingerprint);
      setActiveSavedScenarioId(scenario.id);
      setActiveSavedScenarioName(scenario.name);
      setCompareOpen(false);
      setWorkspaceMessage("Restored Single Trip decision and recalculated options.");
    } catch (error) {
      setWorkspaceMessage(
        error instanceof Error
          ? error.message
          : "Unable to restore the saved scenario."
      );
      setStatus("API_ERROR");
      setApiMessage("Unable to restore scenario via planning services.");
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
    payload: TripPlanningRequest,
    profile: TravelPreferenceProfile
  ) => {
    try {
      setStatus("LOADING");
      setApiMessage("");
      const hasPreferences = hasActivePreferences(profile);
      const result = hasPreferences
        ? await planTripWithPreferences({
            trip_request: payload,
            preferences: profile,
          })
        : null;
      const planningResult = result ? result.planning : await planTrip(payload);
      setPreferenceResult(result);
      setResponse({
        ...planningResult,
        trip_options: reorderTripOptions(planningResult, result?.ranked_option_ids ?? []),
      });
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
          : "Unable to build trip options right now."
      );
    }
  };

  return (
    <section className="surface-card" aria-labelledby="trip-planning-title">
      <h2 id="trip-planning-title">Trip Planning</h2>
      <p className="section-intro">
        Describe your trip in plain language, then find options you can compare, choose, and save.
      </p>

      <form className="preview-form trip-intent-form" onSubmit={onSubmit} noValidate>
        <fieldset className="field-group full intent-block">
          <legend>I want to travel</legend>
          <p className="status-note">Tell us where, when, and for how many people. Roametry keeps your inputs while you refine.</p>
          <div className="intent-grid">
            <div className="field-group">
              <label htmlFor="trip-origin">Trip origin</label>
              <input
                id="trip-origin"
                type="text"
                value={form.origin}
                onChange={(event) => setForm((current) => ({ ...current, origin: event.target.value }))}
                placeholder="e.g., HYD"
                aria-invalid={Boolean(messageMap.origin)}
                required
              />
              <p className="field-help">Airport or city code.</p>
            </div>

            <div className="field-group">
              <label htmlFor="trip-destination">Trip destination</label>
              <input
                id="trip-destination"
                type="text"
                value={form.destination}
                onChange={(event) => setForm((current) => ({ ...current, destination: event.target.value }))}
                placeholder="e.g., GOI or Goa"
                aria-invalid={Boolean(messageMap.destination)}
                required
              />
              <p className="field-help">Use the city or airport you want to reach.</p>
            </div>

            <div className="field-group">
              <label htmlFor="trip-departure-date">Trip departure date</label>
              <input
                id="trip-departure-date"
                type="date"
                value={form.departureDate}
                onChange={(event) => setForm((current) => ({ ...current, departureDate: event.target.value }))}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="trip-return-date">Trip return date</label>
              <input
                id="trip-return-date"
                type="date"
                value={form.returnDate}
                onChange={(event) => setForm((current) => ({ ...current, returnDate: event.target.value }))}
                aria-invalid={Boolean(messageMap.return_date)}
                required
              />
              {messageMap.return_date ? <p className="field-error">{messageMap.return_date}</p> : null}
            </div>

            <div className="field-group">
              <label htmlFor="trip-travelers">Trip travelers</label>
              <input
                id="trip-travelers"
                type="number"
                min={1}
                max={9}
                value={form.travelers}
                onChange={(event) => setForm((current) => ({ ...current, travelers: event.target.value }))}
                aria-invalid={Boolean(messageMap.travelers)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="trip-rooms">Trip rooms</label>
              <input
                id="trip-rooms"
                type="number"
                min={1}
                max={4}
                value={form.rooms}
                onChange={(event) => setForm((current) => ({ ...current, rooms: event.target.value }))}
                aria-invalid={Boolean(messageMap.rooms)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="trip-type">Trip type</label>
              <select id="trip-type" value="ROUND_TRIP" disabled aria-describedby="trip-type-note">
                <option value="ROUND_TRIP">Round trip</option>
              </select>
              <p id="trip-type-note" className="field-help">
                Single-trip planner currently supports round-trip planning.
              </p>
            </div>
          </div>
        </fieldset>

        <TripPreferencePanel
          profile={preferences}
          onChange={setPreferences}
          idPrefix="trip-pref"
        />

        <IntentSummaryCard
          title="Your trip"
          coreLines={tripSummary}
          mustLines={preferenceSummary.must}
          preferLines={preferenceSummary.prefer}
          avoidLines={preferenceSummary.avoid}
        />

        <button type="submit" className="primary-button" disabled={isLoading}>
          {isLoading ? "Finding your options..." : "Find my options"}
        </button>
      </form>

      {status === "LOADING" ? (
        <p className="status-note" role="status">
          Roametry is validating your trip details and preparing flight + stay options.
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
                ? "Next step: choose an option, save this trip, then build it."
                : !activeSavedScenarioId
                  ? "Next step: save this trip, then build it."
                  : "Next step: choose an option to build this trip."}
            </p>
          ) : null}
          {activeSavedScenarioId ? (
            <p className="status-note" role="status">
              Saved: {activeSavedScenarioName || "Scenario"} • Current: {modifiedFromSaved ? "Modified" : "Unchanged"}
            </p>
          ) : null}
          <TripOptionsView
            response={currentResult ?? response}
            selectedOptionIds={selectedOptionIds}
            focusedOptionId={focusedOptionId}
            onFocusOption={setFocusedOptionId}
            onToggleSelection={onToggleSelection}
            onOpenCompare={() => setCompareOpen(true)}
            selectionMessage={selectionMessage}
            evaluationMap={evaluationMap}
            hasPersonalization={hasActivePreferences(preferences)}
            baselineContext={
              currentBaselineContext
            }
            weatherStatus={weatherStatus}
            weatherContext={weatherContext}
            weatherMessage={weatherMessage}
            onRetryWeatherContext={onRetryWeatherContext}
            geographicTradeoffs={activeItinerary?.geographic_overview?.tradeoff_notes ?? []}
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

      {status === "SUCCESS" && compareOpen ? (
        <ComparisonWorkspace
          selectedOptionIds={selectedOptionIds}
          selectedOriginalOptions={selectedOriginalOptions}
          scenarioForm={scenarioForm}
          setScenarioForm={setScenarioForm}
          scenarioStatus={scenarioStatus}
          scenarioMessage={scenarioMessage}
          scenarioResult={scenarioResult}
          onApplyScenario={onApplyScenario}
          onResetScenario={onResetScenario}
          onClose={() => setCompareOpen(false)}
        />
      ) : null}

      {status === "PARTIAL_SUCCESS" && response ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>Partial trip results</h3>
          <p>
            Some required travel information is incomplete right now, so complete trip combinations are unavailable.
          </p>
          <ul>
            {response.domain_outcomes.map((item) => (
              <li key={item.domain}>
                {item.domain}: {item.message}
              </li>
            ))}
          </ul>
          <p className="status-note">What to try next: adjust dates or destination, then run planning again.</p>
          <p className="status-note">Decision summary is partially available and only includes verified metrics.</p>
        </section>
      ) : null}

      {status === "EMPTY" && response ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>No compatible trip options found</h3>
          <p>No options currently satisfy your request and active requirements.</p>
          {preferenceResult?.summary.elimination_reasons?.[0] ? (
            <p>Most restrictive requirement: {preferenceResult.summary.elimination_reasons[0]}</p>
          ) : null}
          {preferenceResult?.summary.relaxation_hints?.[0] ? (
            <p>What changes if relaxed: {preferenceResult.summary.relaxation_hints[0]}</p>
          ) : null}
          <p>What to change: relax must-have limits, shift dates, or broaden destination intent.</p>
          <p className="status-note">Source mode: {response.source.source_mode}</p>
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
          <h3>Please review your trip details</h3>
          <p>Your inputs are preserved. Fix the highlighted fields and try again.</p>
          <ul>
            {validationMessages.map((item) => (
              <li key={`${item.field}-${item.code}`}>{item.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "API_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Trip planning is unavailable</h3>
          <p>{apiMessage || "Please retry in a moment."}</p>
          <p className="status-note">Your trip inputs are still available on this form.</p>
        </section>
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

function TripOptionsView({
  response,
  selectedOptionIds,
  focusedOptionId,
  onFocusOption,
  onToggleSelection,
  onOpenCompare,
  selectionMessage,
  evaluationMap,
  hasPersonalization,
  baselineContext,
  weatherStatus,
  weatherContext,
  weatherMessage,
  onRetryWeatherContext,
  geographicTradeoffs,
}: {
  response: TripPlanningResponse;
  selectedOptionIds: string[];
  focusedOptionId: string | null;
  onFocusOption: (optionId: string) => void;
  onToggleSelection: (optionId: string) => void;
  onOpenCompare: () => void;
  selectionMessage: string;
  evaluationMap: Map<string, ConstraintAwareDecisionFit>;
  hasPersonalization: boolean;
  baselineContext: DecisionBriefBaselineContext | null;
  weatherStatus: WeatherUiStatus;
  weatherContext: WeatherContextResponse | null;
  weatherMessage: string;
  onRetryWeatherContext: () => void;
  geographicTradeoffs: string[];
}) {
  const selectedId = focusedOptionId ?? selectedOptionIds[selectedOptionIds.length - 1] ?? null;
  const brief = buildSingleTripDecisionBrief(response, evaluationMap, selectedId, baselineContext);

  return (
    <section className="trip-results" aria-live="polite">
      <DecisionBriefPanel
        brief={brief}
        title="Trip decision brief"
        extraTradeoffs={geographicTradeoffs}
      />
      <p className="status-note">
        {response.metadata.option_count} options ready for comparison. Ordered by
        estimated trip total.
      </p>
      <p className="status-note">
        {hasPersonalization
          ? "Based on what you told us, ranking reflects your active preferences and must-have limits."
          : "Set preferences to personalize ranking and explanation."}
      </p>
      <p className="status-note">Selected for compare: {selectedOptionIds.length} / {MAX_COMPARE_SELECTION}</p>
      <p className="source-badge" role="status">
        {response.source.source_mode === "DEMO"
          ? "Demo travel data"
          : response.source.source_mode === "SANDBOX"
            ? "Sandbox/Test travel data"
            : "Trip source mode"}
        {": "}
        {response.source.source_mode}
      </p>
      <WeatherContextCard
        status={weatherStatus}
        context={weatherContext}
        message={weatherMessage}
        onRetry={onRetryWeatherContext}
      />
      {selectionMessage ? <p className="field-error" role="status">{selectionMessage}</p> : null}
      <div className="trip-action-row">
        <button
          type="button"
          className="secondary-button"
          onClick={onOpenCompare}
          disabled={selectedOptionIds.length === 0}
        >
          Compare
        </button>
      </div>
      {response.trip_options.map((option) => (
        <TripOptionCard
          key={option.trip_option_id}
          option={option}
          decisionFit={evaluationMap.get(option.trip_option_id) ?? null}
          focused={selectedId === option.trip_option_id}
          selected={selectedOptionIds.includes(option.trip_option_id)}
          onFocusOption={onFocusOption}
          onToggleSelection={onToggleSelection}
        />
      ))}
    </section>
  );
}

function WeatherContextCard({
  status,
  context,
  message,
  onRetry,
}: {
  status: WeatherUiStatus;
  context: WeatherContextResponse | null;
  message: string;
  onRetry: () => void;
}) {
  if (!isRealDataModeEnabled()) {
    return (
      <section className="result-card" aria-live="polite">
        <h3>Weather context</h3>
        <p className="status-note">
          Real-data weather mode is off. Set <code>VITE_REAL_DATA_ENABLED=true</code> to load
          external weather context.
        </p>
      </section>
    );
  }

  return (
    <section className="result-card" aria-live="polite">
      <h3>Weather context</h3>
      {status === "LOADING" ? (
        <p className="status-note" role="status">
          Loading weather context for your travel dates...
        </p>
      ) : null}
      {context ? (
        <>
          <p className="source-badge" role="status">
            Weather data status: {context.provenance.data_status}
          </p>
          <p className="status-note">
            Source: {context.provenance.source}
            {context.location?.timezone ? ` • Timezone: ${context.location.timezone}` : ""}
          </p>
          {context.provenance.retrieved_at ? (
            <p className="status-note">Last retrieved: {formatUtcTime(context.provenance.retrieved_at)}</p>
          ) : null}
          {message ? <p className="status-note">{message}</p> : null}
          {context.days.length > 0 ? (
            <ul>
              {context.days.map((day) => (
                <li key={day.date}>
                  {day.date}: {renderTemp(day.temperature_min_c)} to {renderTemp(day.temperature_max_c)}
                  {day.precipitation_probability_max_pct !== null
                    ? `, rain probability up to ${Math.round(day.precipitation_probability_max_pct)}%`
                    : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p className="status-note">No day-level weather context is available for this window.</p>
          )}
          {context.warnings.length > 0 ? (
            <ul>
              {context.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}

      {status === "UNAVAILABLE" ? (
        <p className="status-note">Live weather is unavailable for this request.</p>
      ) : null}
      {status === "API_ERROR" ? (
        <p className="field-error" role="alert">
          {message || "Unable to load weather context right now."}
        </p>
      ) : null}

      {(status === "UNAVAILABLE" || status === "API_ERROR") && (
        <button type="button" className="secondary-button" onClick={onRetry}>
          Retry weather context
        </button>
      )}
    </section>
  );
}

function renderTemp(value: number | null): string {
  return value === null ? "--" : `${Math.round(value)}C`;
}

function formatUtcTime(raw: string): string {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return parsed.toLocaleString();
}

function TripOptionCard({
  option,
  decisionFit,
  focused,
  selected,
  onFocusOption,
  onToggleSelection,
}: {
  option: TripOption;
  decisionFit: ConstraintAwareDecisionFit | null;
  focused: boolean;
  selected: boolean;
  onFocusOption: (optionId: string) => void;
  onToggleSelection: (optionId: string) => void;
}) {
  const whyLines = option.explanation.slice(0, 2);
  const tradeoffLine = option.explanation[2] ?? option.explanation[1] ?? null;

  return (
    <article className={`result-card trip-option-card ${selected ? "trip-option-card-selected" : ""}`}>
      <p className="status-note result-recommendation-label">{option.fit_summary.label}</p>
      <div className="trip-option-header">
        <h3>{focused ? "Current recommendation focus" : "Trip option"}</h3>
        <p className="price-tag">
          {option.pricing_summary.currency}{" "}
          {Math.round(option.pricing_summary.estimated_trip_total).toLocaleString()}
        </p>
      </div>
      <p className="status-note">
        {option.flight.stops} stop(s) · {option.flight.duration_text} · {option.stay_summary.nights}-night stay
      </p>
      {decisionFit ? (
        <p className="status-note">
          {decisionFit.eligible
            ? "Strong match for your active requirements."
            : "Not eligible under active must-have requirements."}
        </p>
      ) : null}
      <div className="trip-option-actions">
        <button
          type="button"
          className="secondary-button"
          aria-pressed={selected}
          onClick={() => onToggleSelection(option.trip_option_id)}
        >
          {selected ? "Selected for compare" : "Select for compare"}
        </button>
        <button
          type="button"
          className="primary-button"
          aria-pressed={focused}
          onClick={() => onFocusOption(option.trip_option_id)}
        >
          {focused ? "Chosen" : "Choose"}
        </button>
      </div>
      <p>
        {option.flight.origin.code} - {option.flight.destination.code} | {option.stay_summary.nights}
        -night stay in {option.stay_summary.city}
      </p>
      <div className="trip-option-grid">
        <div>
          <h4>Flight</h4>
          <p>
            {option.flight.airline.name} {option.flight.flight_number}
          </p>
          <p>
            {option.pricing_summary.currency}{" "}
            {Math.round(option.pricing_summary.flight_total).toLocaleString()}
          </p>
        </div>
        <div>
          <h4>Hotel</h4>
          <p>{option.hotel.property_name}</p>
          <p>
            {option.pricing_summary.currency}{" "}
            {Math.round(option.pricing_summary.hotel_total).toLocaleString()}
          </p>
        </div>
      </div>
      <p className="status-note">Estimated trip total includes flight total + hotel stay total.</p>
      <p className="status-note">Why</p>
      <ul>
        {whyLines.map((line) => (
          <li key={`${option.trip_option_id}-${line}`}>{line}</li>
        ))}
      </ul>
      {tradeoffLine ? <p className="status-note">Trade-off: {tradeoffLine}</p> : null}
    </article>
  );
}

function ComparisonWorkspace({
  selectedOptionIds,
  selectedOriginalOptions,
  scenarioForm,
  setScenarioForm,
  scenarioStatus,
  scenarioMessage,
  scenarioResult,
  onApplyScenario,
  onResetScenario,
  onClose,
}: {
  selectedOptionIds: string[];
  selectedOriginalOptions: TripOption[];
  scenarioForm: ScenarioFormState;
  setScenarioForm: Dispatch<SetStateAction<ScenarioFormState>>;
  scenarioStatus: ScenarioUiStatus;
  scenarioMessage: string;
  scenarioResult: TripScenarioResponse | null;
  onApplyScenario: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onResetScenario: () => void;
  onClose: () => void;
}) {
  const adjustedMap = useMemo(() => {
    const options = scenarioResult?.adjusted.trip_options ?? [];
    return new Map(options.map((item) => [item.trip_option_id, item]));
  }, [scenarioResult]);

  return (
    <section className="surface-card comparison-workspace" aria-labelledby="trip-comparison-title">
      <div className="comparison-header">
        <h3 id="trip-comparison-title">Deep comparison</h3>
        <div className="comparison-header-actions">
          <button type="button" className="secondary-button" onClick={onClose}>
            Back to results
          </button>
          <button type="button" className="secondary-button" onClick={onResetScenario}>
            Reset scenario
          </button>
        </div>
      </div>
      <p className="status-note">Comparing {selectedOptionIds.length} selected option(s).</p>

      <form className="scenario-form" onSubmit={onApplyScenario}>
        <h4>What-if scenario</h4>
        <p className="status-note">Adjust priorities and recalculate.</p>
        <div className="scenario-grid">
          <div className="field-group">
            <label htmlFor="scenario-travelers">Scenario travelers</label>
            <input
              id="scenario-travelers"
              type="number"
              min={1}
              max={9}
              value={scenarioForm.travelers}
              onChange={(event) =>
                setScenarioForm((current) => ({ ...current, travelers: event.target.value }))
              }
              placeholder="Keep original"
            />
          </div>
          <div className="field-group">
            <label htmlFor="scenario-rooms">Scenario rooms</label>
            <input
              id="scenario-rooms"
              type="number"
              min={1}
              max={4}
              value={scenarioForm.rooms}
              onChange={(event) =>
                setScenarioForm((current) => ({ ...current, rooms: event.target.value }))
              }
              placeholder="Keep original"
            />
          </div>
          <div className="field-group">
            <label htmlFor="scenario-budget">Scenario budget limit (INR)</label>
            <input
              id="scenario-budget"
              type="number"
              min={1}
              value={scenarioForm.budgetLimit}
              onChange={(event) =>
                setScenarioForm((current) => ({ ...current, budgetLimit: event.target.value }))
              }
              placeholder="Optional"
            />
          </div>
          <div className="field-group">
            <label htmlFor="scenario-priority">Scenario priority</label>
            <select
              id="scenario-priority"
              value={scenarioForm.priority}
              onChange={(event) =>
                setScenarioForm((current) => ({
                  ...current,
                  priority: event.target.value as ScenarioPriority,
                }))
              }
            >
              <option value="LOWEST_COST">Lowest Cost</option>
              <option value="BALANCED">Balanced</option>
              <option value="COMFORT">Comfort</option>
            </select>
          </div>
        </div>
        <button type="submit" className="primary-button" disabled={scenarioStatus === "LOADING"}>
          {scenarioStatus === "LOADING" ? "Recalculating scenario..." : "Apply scenario"}
        </button>
      </form>

      {scenarioStatus === "LOADING" ? <p className="status-note" role="status">Recalculating scenario...</p> : null}
      {scenarioMessage ? <p className="status-note">{scenarioMessage}</p> : null}
      {scenarioStatus === "API_ERROR" ? (
        <section className="status-error" role="alert">
          <h4>Scenario recalculation unavailable</h4>
          <p>{scenarioMessage || "Please retry in a moment."}</p>
        </section>
      ) : null}
      {scenarioStatus === "EMPTY" ? (
        <section className="result-card" role="status">
          <h4>No options for adjusted scenario</h4>
          <p>Try relaxing your budget limit or changing traveler/room settings.</p>
        </section>
      ) : null}

      {scenarioResult ? (
        <section className="scenario-delta-panel" aria-live="polite">
          <h4>What changed?</h4>
          <ul>
            {scenarioResult.option_deltas.flatMap((item) =>
              item.change_reasons.map((reason) => (
                <li key={`${item.trip_option_id}-${reason}`}>{reason}</li>
              ))
            )}
          </ul>
          <p className="status-note">
            Decision signals: lowest total {scenarioResult.decision_signals.lowest_total_option_id ?? "N/A"},
            shortest flight {scenarioResult.decision_signals.shortest_flight_option_id ?? "N/A"},
            fewest stops {scenarioResult.decision_signals.fewest_stops_option_id ?? "N/A"}.
          </p>
        </section>
      ) : null}

      <div className="comparison-grid" role="list" aria-label="Selected trip comparison">
        {selectedOriginalOptions.map((option) => {
          const adjusted = adjustedMap.get(option.trip_option_id) ?? null;
          const delta = scenarioResult?.option_deltas.find(
            (item) => item.trip_option_id === option.trip_option_id
          );
          return (
            <article key={option.trip_option_id} className="comparison-card" role="listitem">
              <h4>{option.trip_option_id}</h4>
              <p className="status-note">Trip overview</p>
              <p>{option.flight.origin.code} - {option.flight.destination.code}</p>
              <p>{option.stay_summary.nights}-night stay • {option.hotel.property_name}</p>

              <p className="status-note">Flight</p>
              <p>Duration: {option.flight.duration_text}</p>
              <p>Stops: {option.flight.stops}</p>
              <p>Schedule: {formatDateTime(option.flight.departure_time)} - {formatDateTime(option.flight.arrival_time)}</p>

              <p className="status-note">Stay</p>
              <p>Nightly: {option.hotel.price.currency} {Math.round(option.hotel.price.nightly_price).toLocaleString()}</p>
              <p>Total stay: {option.hotel.price.currency} {Math.round(option.pricing_summary.hotel_total).toLocaleString()}</p>
              <p>{option.hotel.fit_hints.location_convenience_hint}</p>
              <p>{option.hotel.fit_hints.amenity_match_hint}</p>

              <p className="status-note">Cost</p>
              <p>Original total: {option.pricing_summary.currency} {Math.round(option.pricing_summary.estimated_trip_total).toLocaleString()}</p>
              {adjusted ? (
                <p>Adjusted total: {adjusted.pricing_summary.currency} {Math.round(adjusted.pricing_summary.estimated_trip_total).toLocaleString()}</p>
              ) : null}

              <p className="status-note">Fit and trade-offs</p>
              <p>Original fit: {option.fit_summary.label}</p>
              <p>Adjusted fit: {adjusted?.fit_summary.label ?? "Not available"}</p>
              {delta?.absolute_total_change !== null && delta?.absolute_total_change !== undefined ? (
                <p>
                  Change: {delta.absolute_total_change > 0 ? "+" : ""}
                  {Math.round(delta.absolute_total_change).toLocaleString()} INR
                </p>
              ) : null}

              <p className="status-note">Why this option</p>
              <ul>
                {option.explanation.map((line) => (
                  <li key={`${option.trip_option_id}-${line}`}>{line}</li>
                ))}
              </ul>

              <p className="status-note">Provenance: {option.source.trip_source_mode}</p>
            </article>
          );
        })}
      </div>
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

function formatDateTime(value: string): string {
  const date = new Date(value);
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function suggestedScenarioName(destination: string, priority: ScenarioPriority): string {
  const normalizedDestination = normalizeScenarioName(destination) || "Trip";
  if (priority === "LOWEST_COST") {
    return `${normalizedDestination} - Lowest Cost`;
  }
  if (priority === "COMFORT") {
    return `${normalizedDestination} - Comfort`;
  }
  return `${normalizedDestination} - Balanced`;
}

function buildScenarioSnapshot(
  response: TripPlanningResponse
): SaveScenarioInput["snapshot"] {
  const best = response.trip_options[0];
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
      route_summary: null,
      leg_count: 1,
      stay_count: 1,
    };
  }

  return {
    best_trip_option_id: best.trip_option_id,
    estimated_trip_total: best.pricing_summary.estimated_trip_total,
    flight_total: best.pricing_summary.flight_total,
    hotel_total: best.pricing_summary.hotel_total,
    duration_minutes: best.flight.duration_minutes,
    stops: best.flight.stops,
    fit_label: best.fit_summary.label,
    currency: best.pricing_summary.currency,
    route_summary: `${best.flight.origin.code} -> ${best.flight.destination.code}`,
    leg_count: 1,
    stay_count: 1,
  };
}

function buildContextFingerprint(
  request: TripPlanningRequest,
  scenario: TripScenarioAdjustments,
  selectedOptionIds: string[],
  preferences: TravelPreferenceProfile
): string {
  return JSON.stringify({
    request,
    scenario,
    selectedOptionIds: [...selectedOptionIds].sort(),
    preferences,
  });
}

function reorderTripOptions(
  response: TripPlanningResponse,
  rankedOptionIds: string[]
): TripOption[] {
  if (rankedOptionIds.length === 0) {
    return response.trip_options;
  }

  const lookup = new Map(response.trip_options.map((item) => [item.trip_option_id, item]));
  const ranked = rankedOptionIds
    .map((id) => lookup.get(id))
    .filter((item): item is TripOption => Boolean(item));
  const missing = response.trip_options.filter(
    (item) => !rankedOptionIds.includes(item.trip_option_id)
  );
  return [...ranked, ...missing];
}

async function loadActivityContext(
  response: TripPlanningResponse,
  destinationContext: DestinationRecord | null,
  preferences: TravelPreferenceProfile
) {
  const destinationQuery =
    destinationContext?.city_or_locality ??
    destinationContext?.name ??
    response.request.destination_city;

  try {
    return await searchDestinationActivities({
      destination_query: destinationQuery,
      latitude: destinationContext?.latitude ?? null,
      longitude: destinationContext?.longitude ?? null,
      interest_tags: resolveIntentInterests(preferences),
      limit: 18,
    });
  } catch {
    return {
      slice: "BUILD-41_DESTINATION_ACTIVITY_CONTEXT" as const,
      status: "UNAVAILABLE" as const,
      destination_query: destinationQuery,
      activity_results: [],
      metadata: {
        result_count: 0,
        result_limit: 18,
        ordering_strategy: ["unavailable"],
        generated_at: new Date().toISOString(),
      },
      provenance: {
        provider_id: "destination_activity_service",
        provider_name: "Destination activity service",
        source_mode: "UNAVAILABLE" as const,
        freshness: "UNAVAILABLE" as const,
        retrieved_at: null,
        attribution: "https://www.openstreetmap.org/copyright",
      },
      message: "Destination activity lookup is temporarily unavailable.",
      warnings: ["Activity provider did not return results for this request."],
    };
  }
}

function resolvePace(preferences: TravelPreferenceProfile): "RELAXED" | "BALANCED" | "PACKED" {
  if (preferences.priority === "COMFORT") {
    return "RELAXED";
  }
  if (preferences.priority === "LOWEST_COST") {
    return "PACKED";
  }
  return "BALANCED";
}

function resolveIntentInterests(preferences: TravelPreferenceProfile): string[] {
  const interests: string[] = [];
  preferences.soft_preferences.forEach((item) => {
    if (item.preference_id === "BETTER_LOCATION") {
      interests.push("culture");
    }
    if (item.preference_id === "COMFORT") {
      interests.push("nature");
    }
    if (item.preference_id === "BEST_VALUE") {
      interests.push("food");
    }
  });
  return interests.length > 0 ? Array.from(new Set(interests)) : ["culture", "nature"];
}

function resolveIntentAvoid(preferences: TravelPreferenceProfile): string[] {
  const avoid: string[] = [];
  preferences.avoid_preferences.forEach((item) => {
    if (item.preference_id === "AVOID_OVERNIGHT_FLIGHTS") {
      avoid.push("late-night-only activities");
    }
    if (item.preference_id === "AVOID_LONG_FLIGHTS") {
      avoid.push("long-distance transfers");
    }
  });
  return avoid;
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
