import { postJson } from "./apiClient";
import type { TripPlanningRequest, TripPlanningResponse } from "../types/trips";

export async function planTrip(
  payload: TripPlanningRequest
): Promise<TripPlanningResponse> {
  return postJson<TripPlanningRequest, TripPlanningResponse>(
    "/api/v1/trips/plan",
    payload
  );
}

