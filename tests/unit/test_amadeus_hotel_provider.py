from datetime import date

import pytest

from app.models.hotels import HotelProviderError, ProviderHotelSearchRequest
from app.providers.amadeus_client import AmadeusClientError
from app.providers.amadeus_hotel_provider import AmadeusHotelProvider


def _provider() -> AmadeusHotelProvider:
    return AmadeusHotelProvider(
        base_url="https://test.api.amadeus.com",
        client_id="demo",
        client_secret="demo",
        timeout_seconds=1.0,
        cache_ttl_seconds=0,
        cache_max_entries=4,
    )


def test_amadeus_hotel_provider_normalizes_sandbox_offer(monkeypatch) -> None:
    provider = _provider()

    def fake_get_json(path: str, query: dict[str, str]) -> dict:
        assert path == "/v3/shopping/hotel-offers"
        assert query["cityCode"] == "GOI"
        return {
            "data": [
                {
                    "hotel": {
                        "hotelId": "H1",
                        "name": "Ocean View",
                        "rating": "4",
                        "address": {"cityName": "Goa"},
                        "amenities": ["WIFI", "POOL"],
                        "latitude": "15.49",
                        "longitude": "73.82",
                    },
                    "offers": [
                        {
                            "price": {"total": "12000", "currency": "INR"},
                            "room": {"typeEstimated": {"category": "DELUXE_ROOM"}},
                            "policies": {"cancellation": {"type": "FREE_CANCELLATION"}},
                        }
                    ],
                }
            ]
        }

    monkeypatch.setattr(provider._client, "get_json", fake_get_json)

    result = provider.search_hotels(
        ProviderHotelSearchRequest(
            destination="Goa",
            check_in_date=date(2026, 12, 10),
            check_out_date=date(2026, 12, 12),
            guests=2,
            rooms=1,
        )
    )

    assert result.source_mode == "SANDBOX"
    assert result.options
    assert result.options[0].property_name == "Ocean View"
    assert result.options[0].currency == "INR"
    assert result.options[0].cancellation_summary == "FREE_CANCELLATION"


def test_amadeus_hotel_provider_requires_supported_city_code() -> None:
    provider = _provider()

    result = provider.search_hotels(
        ProviderHotelSearchRequest(
            destination="Unknown City",
            check_in_date=date(2026, 12, 10),
            check_out_date=date(2026, 12, 12),
            guests=2,
            rooms=1,
        )
    )

    assert result.source_mode == "SANDBOX"
    assert result.options == []
    assert result.warnings


def test_amadeus_hotel_provider_maps_client_error(monkeypatch) -> None:
    provider = _provider()

    def fail_get_json(path: str, query: dict[str, str]) -> dict:
        _ = (path, query)
        raise AmadeusClientError("rate limit")

    monkeypatch.setattr(provider._client, "get_json", fail_get_json)

    with pytest.raises(HotelProviderError):
        provider.search_hotels(
            ProviderHotelSearchRequest(
                destination="Goa",
                check_in_date=date(2026, 12, 10),
                check_out_date=date(2026, 12, 12),
                guests=2,
                rooms=1,
            )
        )

