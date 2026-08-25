import { postJson } from "./apiClient";
import type {
  FlightSearchRequest,
  FlightSearchResponse,
} from "../types/flights";

export async function searchFlights(
  payload: FlightSearchRequest
): Promise<FlightSearchResponse> {
  return postJson<FlightSearchRequest, FlightSearchResponse>(
    "/api/v1/flights/search",
    payload
  );
}

