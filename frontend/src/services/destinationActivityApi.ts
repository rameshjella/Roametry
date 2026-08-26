import { postJson } from "./apiClient";
import type {
  DestinationActivityRequest,
  DestinationActivityResponse,
} from "../types/destinations";

export async function searchDestinationActivities(
  payload: DestinationActivityRequest
): Promise<DestinationActivityResponse> {
  return postJson<DestinationActivityRequest, DestinationActivityResponse>(
    "/api/v1/destinations/activities",
    payload
  );
}

