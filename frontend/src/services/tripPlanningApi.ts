import { postJson } from "./apiClient";
import type {
  ConstraintAwareMultiCityPlanningRequest,
  ConstraintAwareMultiCityPlanningResponse,
  ConstraintAwareTripPlanningRequest,
  ConstraintAwareTripPlanningResponse,
  MultiCityPlanningResponse,
  MultiCityTripRequest,
  TripPlanningRequest,
  TripPlanningResponse,
  TripScenarioRequest,
  TripScenarioResponse,
} from "../types/trips";

export async function planTrip(
  payload: TripPlanningRequest
): Promise<TripPlanningResponse> {
  return postJson<TripPlanningRequest, TripPlanningResponse>(
    "/api/v1/trips/plan",
    payload
  );
}

export async function evaluateTripScenario(
  payload: TripScenarioRequest
): Promise<TripScenarioResponse> {
  return postJson<TripScenarioRequest, TripScenarioResponse>(
    "/api/v1/trips/scenario",
    payload
  );
}

export async function planMultiCityJourney(
  payload: MultiCityTripRequest
): Promise<MultiCityPlanningResponse> {
  return postJson<MultiCityTripRequest, MultiCityPlanningResponse>(
    "/api/v1/trips/multi-city/plan",
    payload
  );
}

export async function planTripWithPreferences(
  payload: ConstraintAwareTripPlanningRequest
): Promise<ConstraintAwareTripPlanningResponse> {
  return postJson<ConstraintAwareTripPlanningRequest, ConstraintAwareTripPlanningResponse>(
    "/api/v1/trips/plan-with-preferences",
    payload
  );
}

export async function planMultiCityJourneyWithPreferences(
  payload: ConstraintAwareMultiCityPlanningRequest
): Promise<ConstraintAwareMultiCityPlanningResponse> {
  return postJson<
    ConstraintAwareMultiCityPlanningRequest,
    ConstraintAwareMultiCityPlanningResponse
  >("/api/v1/trips/multi-city/plan-with-preferences", payload);
}

