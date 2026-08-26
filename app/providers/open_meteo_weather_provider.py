"""Open-Meteo weather provider for BUILD-39 real-data context."""

from datetime import UTC, datetime, timedelta
import json
from threading import Lock
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.models.weather import (
    ProviderWeatherDay,
    ProviderWeatherRequest,
    ProviderWeatherResult,
    WeatherProviderError,
)
from app.providers.weather_provider import WeatherProvider


class OpenMeteoWeatherProvider(WeatherProvider):
    provider_id = "open_meteo"
    provider_name = "Open-Meteo"

    _cache_lock = Lock()
    _cache: dict[str, tuple[datetime, ProviderWeatherResult]] = {}

    def __init__(
        self,
        *,
        base_url: str = "https://api.open-meteo.com/v1/forecast",
        timeout_seconds: float = 4.0,
        cache_ttl_seconds: int = 900,
        cache_max_entries: int = 128,
    ) -> None:
        self._base_url = base_url
        self._timeout_seconds = timeout_seconds
        self._cache_ttl_seconds = max(0, cache_ttl_seconds)
        self._cache_max_entries = max(1, cache_max_entries)

    def fetch_weather(self, request: ProviderWeatherRequest) -> ProviderWeatherResult:
        cache_key = self._cache_key(request)
        cached = self._get_cached(cache_key)
        if cached is not None:
            return cached

        query = urlencode(
            {
                "latitude": round(request.latitude, 4),
                "longitude": round(request.longitude, 4),
                "start_date": request.start_date.isoformat(),
                "end_date": request.end_date.isoformat(),
                "timezone": request.timezone,
                "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
            }
        )

        url = f"{self._base_url}?{query}"
        raw = self._http_get_json(url)
        result = self._normalize(raw, request)

        self._set_cached(cache_key, result)
        return result

    def _http_get_json(self, url: str) -> dict:
        request = Request(
            url,
            headers={
                "Accept": "application/json",
                "User-Agent": "Roametry/BUILD-39 (+https://github.com/)"
            },
            method="GET",
        )

        try:
            with urlopen(request, timeout=self._timeout_seconds) as response:
                raw = response.read().decode("utf-8")
        except HTTPError as exc:
            if exc.code == 429:
                raise WeatherProviderError("Weather provider rate limit reached.") from exc
            if 400 <= exc.code < 500:
                raise WeatherProviderError("Weather provider rejected the request.") from exc
            raise WeatherProviderError("Weather provider is temporarily unavailable.") from exc
        except URLError as exc:
            raise WeatherProviderError("Weather provider network request failed.") from exc
        except TimeoutError as exc:
            raise WeatherProviderError("Weather provider request timed out.") from exc

        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise WeatherProviderError("Weather provider returned malformed data.") from exc

        if not isinstance(parsed, dict):
            raise WeatherProviderError("Weather provider returned an unsupported response shape.")

        return parsed

    def _normalize(
        self, payload: dict, request: ProviderWeatherRequest
    ) -> ProviderWeatherResult:
        daily = payload.get("daily")
        if not isinstance(daily, dict):
            raise WeatherProviderError("Weather provider response is missing daily forecast data.")

        times = daily.get("time")
        highs = daily.get("temperature_2m_max")
        lows = daily.get("temperature_2m_min")
        rains = daily.get("precipitation_probability_max")

        if not isinstance(times, list) or not isinstance(highs, list) or not isinstance(lows, list):
            raise WeatherProviderError("Weather provider response is missing forecast arrays.")

        count = min(len(times), len(highs), len(lows))
        rain_values = rains if isinstance(rains, list) else []

        days: list[ProviderWeatherDay] = []
        for idx in range(count):
            day_text = times[idx]
            try:
                day_date = datetime.strptime(day_text, "%Y-%m-%d").date()
            except (TypeError, ValueError):
                continue

            if day_date < request.start_date or day_date > request.end_date:
                continue

            max_c = _to_float_or_none(highs[idx])
            min_c = _to_float_or_none(lows[idx])
            rain = _to_float_or_none(rain_values[idx]) if idx < len(rain_values) else None
            days.append(
                ProviderWeatherDay(
                    date=day_date,
                    temperature_max_c=max_c,
                    temperature_min_c=min_c,
                    precipitation_probability_max_pct=rain,
                )
            )

        return ProviderWeatherResult(
            source_mode="LIVE",
            provider_id=self.provider_id,
            provider_name=self.provider_name,
            latitude=_to_float_or_default(payload.get("latitude"), request.latitude),
            longitude=_to_float_or_default(payload.get("longitude"), request.longitude),
            timezone=str(payload.get("timezone")) if payload.get("timezone") else None,
            retrieved_at=datetime.now(UTC),
            days=days,
            warnings=[],
        )

    def _cache_key(self, request: ProviderWeatherRequest) -> str:
        return (
            f"{round(request.latitude, 4)}|{round(request.longitude, 4)}|"
            f"{request.start_date.isoformat()}|{request.end_date.isoformat()}|{request.timezone}"
        )

    def _get_cached(self, key: str) -> ProviderWeatherResult | None:
        if self._cache_ttl_seconds <= 0:
            return None

        with self._cache_lock:
            cached = self._cache.get(key)
            if not cached:
                return None
            expires_at, result = cached
            if datetime.now(UTC) >= expires_at:
                self._cache.pop(key, None)
                return None
            return result.model_copy(deep=True)

    def _set_cached(self, key: str, result: ProviderWeatherResult) -> None:
        if self._cache_ttl_seconds <= 0:
            return

        with self._cache_lock:
            while len(self._cache) >= self._cache_max_entries:
                oldest_key = next(iter(self._cache.keys()))
                self._cache.pop(oldest_key, None)
            self._cache[key] = (
                datetime.now(UTC) + timedelta(seconds=self._cache_ttl_seconds),
                result.model_copy(deep=True),
            )


def _to_float_or_none(value: int | float | str | None) -> float | None:
    if value is None:
        return None

    try:
        return float(str(value))
    except (TypeError, ValueError):
        return None


def _to_float_or_default(value: int | float | str | None, default: float) -> float:
    parsed = _to_float_or_none(value)
    return default if parsed is None else parsed

