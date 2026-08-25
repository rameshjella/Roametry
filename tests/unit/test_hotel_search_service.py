from datetime import date

import pytest

from app.application.hotel_search_service import HotelSearchService
from app.models.hotels import (
    HotelProviderError,
    HotelSearchRequest,
    HotelValidationError,
    ProviderHotelSearchRequest,
    ProviderHotelSearchResult,
)
from app.providers.demo_hotel_provider import DemoHotelProvider
from app.providers.hotel_provider import HotelProvider


class BrokenHotelProvider(HotelProvider):
    def search_hotels(self, request: ProviderHotelSearchRequest) -> ProviderHotelSearchResult:
        raise RuntimeError("provider down")


def test_service_returns_normalized_and_ordered_hotels() -> None:
    service = HotelSearchService(DemoHotelProvider())

    response = service.search(
        HotelSearchRequest(
            destination="goa",
            check_in_date=date(2026, 11, 10),
            check_out_date=date(2026, 11, 13),
            guests=2,
            rooms=1,
        )
    )

    assert response.request.destination == "Goa"
    assert response.source.source_mode == "DEMO"
    assert response.metadata.result_count == len(response.results)
    assert response.results == sorted(
        response.results,
        key=lambda item: (
            item.price.total_stay_price,
            -item.demo_rating,
            item.location.distance_from_center_km,
        ),
    )


def test_service_rejects_zero_night_stay() -> None:
    service = HotelSearchService(DemoHotelProvider())

    with pytest.raises(HotelValidationError) as exc:
        service.search(
            HotelSearchRequest(
                destination="Goa",
                check_in_date=date(2026, 11, 10),
                check_out_date=date(2026, 11, 10),
                guests=2,
                rooms=1,
            )
        )

    assert any(item["code"] == "ZERO_NIGHT_STAY" for item in exc.value.details)


def test_service_rejects_checkout_before_checkin() -> None:
    service = HotelSearchService(DemoHotelProvider())

    with pytest.raises(HotelValidationError) as exc:
        service.search(
            HotelSearchRequest(
                destination="Goa",
                check_in_date=date(2026, 11, 11),
                check_out_date=date(2026, 11, 10),
                guests=2,
                rooms=1,
            )
        )

    assert any(item["code"] == "CHECKOUT_BEFORE_CHECKIN" for item in exc.value.details)


def test_service_calculates_stay_length_and_total_price() -> None:
    service = HotelSearchService(DemoHotelProvider())

    response = service.search(
        HotelSearchRequest(
            destination="Jaipur",
            check_in_date=date(2026, 11, 10),
            check_out_date=date(2026, 11, 14),
            guests=2,
            rooms=1,
        )
    )

    assert response.results
    option = response.results[0]
    assert option.price.nights == 4
    assert option.price.total_stay_price > 0
    assert option.price.total_stay_price <= option.price.nightly_price * option.price.nights


def test_service_maps_provider_failure() -> None:
    service = HotelSearchService(BrokenHotelProvider())

    with pytest.raises(HotelProviderError):
        service.search(
            HotelSearchRequest(
                destination="Goa",
                check_in_date=date(2026, 11, 10),
                check_out_date=date(2026, 11, 13),
                guests=2,
                rooms=1,
            )
        )


