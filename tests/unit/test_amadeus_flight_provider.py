from datetime import date

import pytest

from app.models.flights import FlightProviderError, ProviderFlightSearchRequest
from app.providers.amadeus_client import AmadeusClientError
from app.providers.amadeus_flight_provider import AmadeusFlightProvider


def _provider() -> AmadeusFlightProvider:
    return AmadeusFlightProvider(
        base_url="https://test.api.amadeus.com",
        client_id="demo",
        client_secret="demo",
        timeout_seconds=1.0,
        cache_ttl_seconds=0,
        cache_max_entries=4,
    )


def test_amadeus_flight_provider_normalizes_sandbox_offer(monkeypatch) -> None:
    provider = _provider()

    def fake_get_json(path: str, query: dict[str, str]) -> dict:
        assert path == "/v2/shopping/flight-offers"
        assert query["originLocationCode"] == "DEL"
        return {
            "data": [
                {
                    "id": "1",
                    "validatingAirlineCodes": ["AI"],
                    "price": {"grandTotal": "15500.50", "currency": "INR"},
                    "itineraries": [
                        {
                            "segments": [
                                {
                                    "departure": {"iataCode": "DEL", "at": "2026-12-10T08:00:00+05:30"},
                                    "arrival": {"iataCode": "GOI", "at": "2026-12-10T10:30:00+05:30"},
                                    "carrierCode": "AI",
                                    "number": "866",
                                }
                            ]
                        }
                    ],
                    "travelerPricings": [
                        {
                            "fareDetailsBySegment": [
                                {"cabin": "ECONOMY"}
                            ]
                        }
                    ],
                }
            ]
        }

    monkeypatch.setattr(provider._client, "get_json", fake_get_json)

    result = provider.search_flights(
        ProviderFlightSearchRequest(
            origin="DEL",
            destination="GOI",
            departure_date=date(2026, 12, 10),
            return_date=None,
            travelers=1,
            trip_type="ONE_WAY",
        )
    )

    assert result.source_mode == "SANDBOX"
    assert result.options
    assert result.options[0].airline_code == "AI"
    assert result.options[0].price_amount == 15500.50
    assert result.options[0].cabin_class == "Economy"


def test_amadeus_flight_provider_maps_client_error(monkeypatch) -> None:
    provider = _provider()

    def fail_get_json(path: str, query: dict[str, str]) -> dict:
        _ = (path, query)
        raise AmadeusClientError("down")

    monkeypatch.setattr(provider._client, "get_json", fail_get_json)

    with pytest.raises(FlightProviderError):
        provider.search_flights(
            ProviderFlightSearchRequest(
                origin="DEL",
                destination="GOI",
                departure_date=date(2026, 12, 10),
                return_date=None,
                travelers=1,
                trip_type="ONE_WAY",
            )
        )


