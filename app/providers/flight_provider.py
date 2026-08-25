"""Provider boundary for flight discovery."""

from abc import ABC, abstractmethod

from app.models.flights import ProviderFlightSearchRequest, ProviderSearchResult


class FlightProvider(ABC):
    @abstractmethod
    def search_flights(
        self, request: ProviderFlightSearchRequest
    ) -> ProviderSearchResult:
        """Return provider-native flight records for the given search request."""

