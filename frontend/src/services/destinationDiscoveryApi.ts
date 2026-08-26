import { postJson } from "./apiClient";
import type {
  DestinationSearchRequest,
  DestinationSearchResponse,
} from "../types/destinations";

export async function searchDestinations(
  payload: DestinationSearchRequest
): Promise<DestinationSearchResponse> {
  return postJson<DestinationSearchRequest, DestinationSearchResponse>(
    "/api/v1/destinations/search",
    payload
  );
}

