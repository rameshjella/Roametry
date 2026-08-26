import { postJson } from "./apiClient";
import type { WeatherContextRequest, WeatherContextResponse } from "../types/trips";

export async function fetchWeatherContext(
  payload: WeatherContextRequest
): Promise<WeatherContextResponse> {
  return postJson<WeatherContextRequest, WeatherContextResponse>(
    "/api/v1/trips/weather-context",
    payload
  );
}

