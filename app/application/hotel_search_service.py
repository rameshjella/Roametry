"""Application service for BUILD-05 hotel discovery."""

from datetime import UTC, datetime

from typing import Literal

from app.models.hotels import (
    HotelFitHints,
    HotelLocation,
    HotelOption,
    HotelPrice,
    HotelProviderError,
    HotelSearchMetadata,
    HotelSearchRequest,
    HotelSearchResponse,
    HotelSourceMetadata,
    HotelValidationError,
    NormalizedHotelSearchRequest,
    ProviderHotelRecord,
    ProviderHotelSearchRequest,
)
from app.models.planning_preview import ValidationMessage
from app.providers.hotel_provider import HotelProvider


_DESTINATIONS: dict[str, str] = {
    "GOA": "Goa",
    "BENGALURU": "Bengaluru",
    "JAIPUR": "Jaipur",
}


class HotelSearchService:
    """Validates request, invokes provider, and normalizes canonical response."""

    def __init__(self, provider: HotelProvider) -> None:
        self.provider = provider

    def search(self, request: HotelSearchRequest) -> HotelSearchResponse:
        normalized = self._normalize_request(request)
        validation_errors = self._validate(normalized)
        if validation_errors:
            raise HotelValidationError([item.model_dump() for item in validation_errors])

        provider_request = ProviderHotelSearchRequest(**normalized.model_dump())

        try:
            provider_result = self.provider.search_hotels(provider_request)
        except HotelProviderError:
            raise
        except Exception as exc:  # pragma: no cover - protective boundary
            raise HotelProviderError("Provider request failed.") from exc

        nights = (normalized.check_out_date - normalized.check_in_date).days
        options = [
            self._normalize_option(raw, normalized, nights)
            for raw in provider_result.options
            if raw.max_guests_per_room * normalized.rooms >= normalized.guests
        ]
        self._attach_value_hints(options)
        options.sort(
            key=lambda item: (
                item.price.total_stay_price,
                -item.demo_rating,
                item.location.distance_from_center_km
                if item.location.distance_from_center_km is not None
                else float("inf"),
            )
        )

        return HotelSearchResponse(
            request=normalized,
            results=options,
            metadata=HotelSearchMetadata(
                result_count=len(options),
                sort_strategy=["total_stay_price_asc", "demo_rating_desc", "distance_asc"],
                generated_at=datetime.now(UTC),
            ),
            source=HotelSourceMetadata(
                source_mode=provider_result.source_mode,
                provider_id=provider_result.provider_id,
                provider_name=provider_result.provider_name,
                retrieved_at=provider_result.retrieved_at,
            ),
            warnings=provider_result.warnings,
        )

    def _normalize_request(self, request: HotelSearchRequest) -> NormalizedHotelSearchRequest:
        destination_key = request.destination.upper()
        return NormalizedHotelSearchRequest(
            destination=_DESTINATIONS.get(destination_key, request.destination.title()),
            check_in_date=request.check_in_date,
            check_out_date=request.check_out_date,
            guests=request.guests,
            rooms=request.rooms,
        )

    def _validate(self, request: NormalizedHotelSearchRequest) -> list[ValidationMessage]:
        messages: list[ValidationMessage] = []

        if not request.destination:
            messages.append(
                ValidationMessage(
                    code="DESTINATION_REQUIRED",
                    field="destination",
                    message="Destination is required.",
                )
            )

        if request.check_out_date < request.check_in_date:
            messages.append(
                ValidationMessage(
                    code="CHECKOUT_BEFORE_CHECKIN",
                    field="check_out_date",
                    message="Check-out date cannot be before check-in date.",
                )
            )

        if request.check_out_date == request.check_in_date:
            messages.append(
                ValidationMessage(
                    code="ZERO_NIGHT_STAY",
                    field="check_out_date",
                    message="Stay must include at least one night.",
                )
            )

        if request.guests < 1:
            messages.append(
                ValidationMessage(
                    code="GUESTS_INVALID",
                    field="guests",
                    message="Guests must be at least 1.",
                )
            )

        if request.rooms < 1:
            messages.append(
                ValidationMessage(
                    code="ROOMS_INVALID",
                    field="rooms",
                    message="Rooms must be at least 1.",
                )
            )

        return messages

    def _normalize_option(
        self,
        raw: ProviderHotelRecord,
        request: NormalizedHotelSearchRequest,
        nights: int,
    ) -> HotelOption:
        nightly = raw.base_nightly_rate
        subtotal = nightly * nights * request.rooms
        guest_surcharge = max(0, request.guests - request.rooms) * 220
        discount = subtotal * (raw.long_stay_discount_pct / 100) if nights >= 4 else 0
        total_stay_price = round(subtotal + guest_surcharge - discount, 2)

        return HotelOption(
            option_id=raw.provider_option_id,
            property_name=raw.property_name,
            category=raw.category,
            demo_rating=raw.demo_rating,
            room_type=raw.room_type,
            location=HotelLocation(
                city=request.destination,
                area=raw.area,
                distance_from_center_km=raw.distance_from_center_km,
            ),
            check_in_date=request.check_in_date,
            check_out_date=request.check_out_date,
            guests=request.guests,
            rooms=request.rooms,
            max_guests_per_room=raw.max_guests_per_room,
            amenities=raw.amenities,
            price=HotelPrice(
                nightly_price=round(nightly, 2),
                total_stay_price=total_stay_price,
                nights=nights,
                currency=raw.currency,
            ),
            fit_hints=HotelFitHints(
                value_hint="Balanced value",
                location_convenience_hint=self._location_hint(raw.distance_from_center_km),
                amenity_match_hint=self._amenity_hint(raw.amenities),
                stay_value_hint=self._stay_value_hint(nights, raw.long_stay_discount_pct),
            ),
            cancellation_summary=raw.cancellation_summary,
            source_url=raw.source_url,
        )

    def _attach_value_hints(self, options: list[HotelOption]) -> None:
        if not options:
            return

        ordered = sorted(option.price.nightly_price for option in options)
        median = ordered[len(ordered) // 2]

        for option in options:
            if option.price.nightly_price <= median * 0.95:
                option.fit_hints.value_hint = "Good value"
            elif option.price.nightly_price > median * 1.12:
                option.fit_hints.value_hint = "Premium stay"
            else:
                option.fit_hints.value_hint = "Balanced value"

    def _location_hint(
        self, distance: float | None
    ) -> Literal[
        "Very convenient location", "Convenient location", "Out-of-center location"
    ]:
        if distance is None:
            return "Out-of-center location"
        if distance <= 1.2:
            return "Very convenient location"
        if distance <= 2.0:
            return "Convenient location"
        return "Out-of-center location"

    def _amenity_hint(
        self, amenities: list[str]
    ) -> Literal["Amenity-rich stay", "Comfortable essentials", "Limited amenities"]:
        amenity_score = len({"Wi-Fi", "Breakfast", "Pool", "Workspace"}.intersection(amenities))
        if amenity_score >= 3:
            return "Amenity-rich stay"
        if amenity_score >= 2:
            return "Comfortable essentials"
        return "Limited amenities"

    def _stay_value_hint(
        self, nights: int, discount_pct: float
    ) -> Literal[
        "Good for short stays", "Good for longer stays", "No long-stay benefit"
    ]:
        if nights >= 4 and discount_pct > 0:
            return "Good for longer stays"
        if nights <= 2:
            return "Good for short stays"
        return "No long-stay benefit"


