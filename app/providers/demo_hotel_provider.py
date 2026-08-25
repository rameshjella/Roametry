"""Deterministic offline provider for BUILD-05 hotel discovery."""

from app.models.hotels import (
    ProviderHotelRecord,
    ProviderHotelSearchRequest,
    ProviderHotelSearchResult,
)
from app.providers.hotel_provider import HotelProvider


_DESTINATION_FIXTURES: dict[str, list[ProviderHotelRecord]] = {
    "GOA": [
        ProviderHotelRecord(
            provider_option_id="DEMO-GOA-1",
            property_name="Azure Coast Retreat",
            category="4-star",
            demo_rating=4.4,
            room_type="Sea View Room",
            area="Candolim",
            distance_from_center_km=1.6,
            max_guests_per_room=2,
            amenities=["Wi-Fi", "Breakfast", "Pool", "Beach shuttle"],
            base_nightly_rate=6400,
            long_stay_discount_pct=8,
        ),
        ProviderHotelRecord(
            provider_option_id="DEMO-GOA-2",
            property_name="Palm Courtyard Inn",
            category="3-star",
            demo_rating=4.1,
            room_type="Courtyard King",
            area="Panaji",
            distance_from_center_km=0.8,
            max_guests_per_room=2,
            amenities=["Wi-Fi", "Breakfast", "Workspace"],
            base_nightly_rate=5200,
            long_stay_discount_pct=5,
        ),
        ProviderHotelRecord(
            provider_option_id="DEMO-GOA-3",
            property_name="Luna Bay Suites",
            category="5-star",
            demo_rating=4.7,
            room_type="Premium Suite",
            area="Calangute",
            distance_from_center_km=2.3,
            max_guests_per_room=3,
            amenities=["Wi-Fi", "Breakfast", "Pool", "Spa", "Gym"],
            base_nightly_rate=9200,
            long_stay_discount_pct=10,
        ),
    ],
    "BENGALURU": [
        ProviderHotelRecord(
            provider_option_id="DEMO-BLR-1",
            property_name="Garden Mile Residency",
            category="4-star",
            demo_rating=4.3,
            room_type="Executive Queen",
            area="Indiranagar",
            distance_from_center_km=1.1,
            max_guests_per_room=2,
            amenities=["Wi-Fi", "Breakfast", "Workspace", "Gym"],
            base_nightly_rate=5800,
            long_stay_discount_pct=7,
        ),
        ProviderHotelRecord(
            provider_option_id="DEMO-BLR-2",
            property_name="Skyline Business Stay",
            category="3-star",
            demo_rating=4.0,
            room_type="Urban Studio",
            area="MG Road",
            distance_from_center_km=0.7,
            max_guests_per_room=2,
            amenities=["Wi-Fi", "Workspace"],
            base_nightly_rate=4600,
            long_stay_discount_pct=4,
        ),
        ProviderHotelRecord(
            provider_option_id="DEMO-BLR-3",
            property_name="Cedar Luxe Hotel",
            category="5-star",
            demo_rating=4.6,
            room_type="Club Floor Room",
            area="Koramangala",
            distance_from_center_km=2.0,
            max_guests_per_room=3,
            amenities=["Wi-Fi", "Breakfast", "Pool", "Gym", "Airport transfer"],
            base_nightly_rate=8600,
            long_stay_discount_pct=9,
        ),
    ],
    "JAIPUR": [
        ProviderHotelRecord(
            provider_option_id="DEMO-JAI-1",
            property_name="Amber Courtyard Haveli",
            category="4-star",
            demo_rating=4.5,
            room_type="Heritage Deluxe",
            area="Bani Park",
            distance_from_center_km=1.4,
            max_guests_per_room=2,
            amenities=["Wi-Fi", "Breakfast", "Pool"],
            base_nightly_rate=6100,
            long_stay_discount_pct=8,
        ),
        ProviderHotelRecord(
            provider_option_id="DEMO-JAI-2",
            property_name="Pink City Comfort",
            category="3-star",
            demo_rating=4.1,
            room_type="Superior Double",
            area="MI Road",
            distance_from_center_km=0.9,
            max_guests_per_room=2,
            amenities=["Wi-Fi", "Breakfast", "Workspace"],
            base_nightly_rate=4300,
            long_stay_discount_pct=5,
        ),
        ProviderHotelRecord(
            provider_option_id="DEMO-JAI-3",
            property_name="Raj Vista Palace",
            category="5-star",
            demo_rating=4.8,
            room_type="Royal Suite",
            area="Civil Lines",
            distance_from_center_km=2.2,
            max_guests_per_room=3,
            amenities=["Wi-Fi", "Breakfast", "Pool", "Spa", "Gym"],
            base_nightly_rate=9800,
            long_stay_discount_pct=10,
        ),
    ],
}


class DemoHotelProvider(HotelProvider):
    provider_id = "demo_hotel_provider"
    provider_name = "Roametry Demo Hotels"

    def search_hotels(self, request: ProviderHotelSearchRequest) -> ProviderHotelSearchResult:
        key = request.destination.upper()

        if key in {"ZZZ", "NOWHERE"}:
            return ProviderHotelSearchResult(
                source_mode="DEMO",
                provider_id=self.provider_id,
                provider_name=self.provider_name,
                options=[],
                warnings=["Demo provider has no hotel fixtures for this destination yet."],
            )

        fixtures = _DESTINATION_FIXTURES.get(key)
        if not fixtures:
            fixtures = self._build_fallback_fixtures(key)

        demand_factor = (request.guests * 160) + (request.rooms * 220)
        weekday_factor = request.check_in_date.weekday() * 95

        options = [
            fixture.model_copy(
                update={
                    "base_nightly_rate": round(
                        fixture.base_nightly_rate + demand_factor + weekday_factor,
                        2,
                    )
                }
            )
            for fixture in fixtures
        ]

        return ProviderHotelSearchResult(
            source_mode="DEMO",
            provider_id=self.provider_id,
            provider_name=self.provider_name,
            options=options,
            warnings=[
                "Demo mode is active. Hotel options are deterministic sample data.",
            ],
        )

    def _build_fallback_fixtures(self, destination_key: str) -> list[ProviderHotelRecord]:
        city = destination_key.title()
        return [
            ProviderHotelRecord(
                provider_option_id=f"DEMO-{destination_key}-1",
                property_name=f"{city} Central Stay",
                category="3-star",
                demo_rating=4.0,
                room_type="Comfort Room",
                area="City Center",
                distance_from_center_km=1.0,
                max_guests_per_room=2,
                amenities=["Wi-Fi", "Breakfast"],
                base_nightly_rate=4800,
                long_stay_discount_pct=5,
            ),
            ProviderHotelRecord(
                provider_option_id=f"DEMO-{destination_key}-2",
                property_name=f"{city} Signature Hotel",
                category="4-star",
                demo_rating=4.4,
                room_type="Premium Room",
                area="Main District",
                distance_from_center_km=1.8,
                max_guests_per_room=2,
                amenities=["Wi-Fi", "Breakfast", "Pool"],
                base_nightly_rate=6800,
                long_stay_discount_pct=8,
            ),
        ]
