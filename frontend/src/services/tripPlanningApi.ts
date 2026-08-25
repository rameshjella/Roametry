import { postJson } from "./apiClient";
import type {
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

