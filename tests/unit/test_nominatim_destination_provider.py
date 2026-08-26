from app.models.destinations import ProviderDestinationSearchRequest
from app.providers.nominatim_destination_provider import NominatimDestinationProvider


def test_nominatim_provider_normalizes_payload(monkeypatch) -> None:
    provider = NominatimDestinationProvider(cache_ttl_seconds=0)

    def fake_http_get_json(url: str):
        assert "q=Goa" in url
        return [
            {
                "place_id": 123,
                "display_name": "Goa, India",
                "name": "Goa",
                "lat": "15.3004",
                "lon": "74.0855",
                "type": "administrative",
                "address": {
                    "country": "India",
                    "state": "Goa",
                    "city": "Goa",
                },
            }
        ]

    monkeypatch.setattr(provider, "_http_get_json", fake_http_get_json)
    result = provider.search_destinations(
        ProviderDestinationSearchRequest(query="Goa", limit=8)
    )

    assert result.provider_id == "nominatim"
    assert result.source_mode == "LIVE"
    assert len(result.results) == 1
    assert result.results[0].provider_id == "123"
    assert result.results[0].country == "India"


def test_nominatim_provider_marks_cached_freshness(monkeypatch) -> None:
    provider = NominatimDestinationProvider(cache_ttl_seconds=60)

    payload = [
        {
            "place_id": 1,
            "display_name": "Paris, France",
            "name": "Paris",
            "lat": "48.85",
            "lon": "2.35",
            "type": "city",
            "address": {"country": "France", "state": "Ile-de-France", "city": "Paris"},
        }
    ]
    monkeypatch.setattr(provider, "_http_get_json", lambda url: payload)

    first = provider.search_destinations(ProviderDestinationSearchRequest(query="Paris", limit=5))
    second = provider.search_destinations(ProviderDestinationSearchRequest(query="Paris", limit=5))

    assert first.freshness == "RETRIEVED"
    assert second.freshness == "CACHED"

