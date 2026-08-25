from datetime import date

from app.models.hotels import ProviderHotelSearchRequest
from app.providers.demo_hotel_provider import DemoHotelProvider


provider = DemoHotelProvider()


def test_demo_hotel_provider_is_deterministic() -> None:
    request = ProviderHotelSearchRequest(
        destination="Goa",
        check_in_date=date(2026, 11, 10),
        check_out_date=date(2026, 11, 13),
        guests=2,
        rooms=1,
    )

    first = provider.search_hotels(request)
    second = provider.search_hotels(request)

    assert first.model_dump() == second.model_dump()
    assert first.source_mode == "DEMO"
    assert len(first.options) >= 1


def test_demo_hotel_provider_is_input_sensitive() -> None:
    goa = provider.search_hotels(
        ProviderHotelSearchRequest(
            destination="Goa",
            check_in_date=date(2026, 11, 10),
            check_out_date=date(2026, 11, 13),
            guests=2,
            rooms=1,
        )
    )
    jaipur = provider.search_hotels(
        ProviderHotelSearchRequest(
            destination="Jaipur",
            check_in_date=date(2026, 11, 10),
            check_out_date=date(2026, 11, 13),
            guests=2,
            rooms=1,
        )
    )

    assert goa.options[0].property_name != jaipur.options[0].property_name


def test_demo_hotel_provider_empty_fixture() -> None:
    result = provider.search_hotels(
        ProviderHotelSearchRequest(
            destination="ZZZ",
            check_in_date=date(2026, 11, 10),
            check_out_date=date(2026, 11, 13),
            guests=2,
            rooms=1,
        )
    )

    assert result.options == []
    assert result.warnings

