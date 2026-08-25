import { postJson } from "./apiClient";
import type { HotelSearchRequest, HotelSearchResponse } from "../types/hotels";

export async function searchHotels(
  payload: HotelSearchRequest
): Promise<HotelSearchResponse> {
  return postJson<HotelSearchRequest, HotelSearchResponse>(
    "/api/v1/hotels/search",
    payload
  );
}
