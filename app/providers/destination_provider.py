"""Provider boundary for destination discovery."""

from abc import ABC, abstractmethod

from app.models.destinations import (
    ProviderDestinationSearchRequest,
    ProviderDestinationSearchResult,
)


class DestinationProvider(ABC):
    @abstractmethod
    def search_destinations(
        self, request: ProviderDestinationSearchRequest
    ) -> ProviderDestinationSearchResult:
        """Return provider-backed destination records for a search query."""
