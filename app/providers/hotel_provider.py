"""Provider boundary for hotel discovery."""

from abc import ABC, abstractmethod

from app.models.hotels import ProviderHotelSearchRequest, ProviderHotelSearchResult


class HotelProvider(ABC):
    @abstractmethod
    def search_hotels(
        self, request: ProviderHotelSearchRequest
    ) -> ProviderHotelSearchResult:
        """Return provider-native hotel records for the given search request."""
