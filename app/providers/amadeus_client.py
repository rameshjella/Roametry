"""Minimal Amadeus test-environment client used by BUILD-43 providers."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
import json
from threading import Lock
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


class AmadeusClientError(Exception):
    """Signals recoverable client failures for provider-safe messaging."""


class AmadeusClient:
    _token_lock = Lock()
    _token_cache: dict[str, tuple[datetime, str]] = {}

    def __init__(
        self,
        *,
        base_url: str,
        client_id: str,
        client_secret: str,
        timeout_seconds: float,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._client_id = client_id.strip()
        self._client_secret = client_secret.strip()
        self._timeout_seconds = timeout_seconds

    @property
    def credentials_available(self) -> bool:
        return bool(self._client_id and self._client_secret)

    def get_json(self, path: str, query: dict[str, str]) -> dict:
        token = self._access_token()
        url = f"{self._base_url}{path}?{urlencode(query)}"
        request = Request(
            url,
            method="GET",
            headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/json",
            },
        )
        return self._perform_json_request(request)

    def _access_token(self) -> str:
        if not self.credentials_available:
            raise AmadeusClientError(
                "Amadeus sandbox credentials are not configured. Set ROAMETRY_AMADEUS_CLIENT_ID and ROAMETRY_AMADEUS_CLIENT_SECRET."
            )

        cache_key = f"{self._base_url}|{self._client_id}"
        with self._token_lock:
            cached = self._token_cache.get(cache_key)
            if cached and datetime.now(UTC) < cached[0]:
                return cached[1]

        token_url = f"{self._base_url}/v1/security/oauth2/token"
        payload = urlencode(
            {
                "grant_type": "client_credentials",
                "client_id": self._client_id,
                "client_secret": self._client_secret,
            }
        ).encode("utf-8")
        request = Request(
            token_url,
            method="POST",
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept": "application/json",
            },
            data=payload,
        )
        response = self._perform_json_request(request)

        token = str(response.get("access_token") or "").strip()
        expires_in = int(response.get("expires_in") or 0)
        if not token or expires_in <= 0:
            raise AmadeusClientError("Amadeus sandbox authentication returned an invalid token response.")

        expires_at = datetime.now(UTC) + timedelta(seconds=max(30, expires_in - 30))
        with self._token_lock:
            self._token_cache[cache_key] = (expires_at, token)
        return token

    def _perform_json_request(self, request: Request) -> dict:
        try:
            with urlopen(request, timeout=self._timeout_seconds) as response:
                raw = response.read().decode("utf-8")
        except HTTPError as exc:
            if exc.code in {401, 403}:
                raise AmadeusClientError(
                    "Amadeus sandbox credentials are invalid or unauthorized for this API."
                ) from exc
            if exc.code == 429:
                raise AmadeusClientError(
                    "Amadeus sandbox rate limit reached. Try again shortly."
                ) from exc
            if 400 <= exc.code < 500:
                raise AmadeusClientError(
                    "Amadeus sandbox rejected this search request."
                ) from exc
            raise AmadeusClientError(
                "Amadeus sandbox is temporarily unavailable."
            ) from exc
        except URLError as exc:
            raise AmadeusClientError(
                "Amadeus sandbox is unreachable from this environment."
            ) from exc
        except TimeoutError as exc:
            raise AmadeusClientError("Amadeus sandbox request timed out.") from exc

        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise AmadeusClientError("Amadeus sandbox returned malformed JSON.") from exc

        if not isinstance(parsed, dict):
            raise AmadeusClientError("Amadeus sandbox returned an unexpected response payload.")
        return parsed

