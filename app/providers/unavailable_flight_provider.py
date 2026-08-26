"""Provider that intentionally reports unavailable flight data."""

from app.models.flights import FlightProviderError, ProviderFlightSearchRequest, ProviderSearchResult
from app.providers.flight_provider import FlightProvider


class UnavailableFlightProvider(FlightProvider):
    provider_id = "flight_provider_unavailable"
    provider_name = "Flight provider unavailable"

    def __init__(self, message: str) -> None:
        self._message = message

    def search_flights(self, request: ProviderFlightSearchRequest) -> ProviderSearchResult:
        _ = request
        raise FlightProviderError(self._message)

