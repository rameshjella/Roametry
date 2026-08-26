"""Provider that intentionally reports unavailable hotel data."""

from app.models.hotels import HotelProviderError, ProviderHotelSearchRequest, ProviderHotelSearchResult
from app.providers.hotel_provider import HotelProvider


class UnavailableHotelProvider(HotelProvider):
    provider_id = "hotel_provider_unavailable"
    provider_name = "Hotel provider unavailable"

    def __init__(self, message: str) -> None:
        self._message = message

    def search_hotels(self, request: ProviderHotelSearchRequest) -> ProviderHotelSearchResult:
        _ = request
        raise HotelProviderError(self._message)

