"""Deterministic offline demo provider for BUILD-04 flight discovery."""

from datetime import date, datetime, time, timedelta

from app.models.flights import (
    ProviderFlightRecord,
    ProviderFlightSearchRequest,
    ProviderFlightSegment,
    ProviderSearchResult,
)
from app.providers.flight_provider import FlightProvider


_AIRLINES: tuple[tuple[str, str], ...] = (
    ("AI", "Air India"),
    ("6E", "IndiGo"),
    ("UK", "Vistara"),
    ("SG", "SpiceJet"),
)


class DemoFlightProvider(FlightProvider):
    provider_id = "demo_flight_provider"
    provider_name = "Roametry Demo Flights"

    def search_flights(
        self, request: ProviderFlightSearchRequest
    ) -> ProviderSearchResult:
        if request.origin == "ZZZ" or request.destination == "ZZZ":
            return ProviderSearchResult(
                source_mode="DEMO",
                provider_id=self.provider_id,
                provider_name=self.provider_name,
                options=[],
                warnings=[
                    "Demo provider has no fixtures for this airport code yet.",
                ],
            )

        route_seed = _route_seed(request.origin, request.destination)
        options: list[ProviderFlightRecord] = []

        base_times = (time(6, 45), time(11, 20), time(18, 5))
        for index, base_time in enumerate(base_times):
            airline = _AIRLINES[(route_seed + index) % len(_AIRLINES)]
            outbound_stops = 0 if index != 2 else 1
            outbound_minutes = 95 + ((route_seed + (index * 19)) % 125)
            outbound_departure = datetime.combine(
                request.departure_date,
                _shift_time(base_time, (route_seed + (index * 7)) % 50),
            )
            outbound_arrival = outbound_departure + timedelta(minutes=outbound_minutes)

            segments = [
                ProviderFlightSegment(
                    segment_id=f"{request.origin}-{request.destination}-OUT-{index+1}",
                    origin_code=request.origin,
                    destination_code=request.destination,
                    departure_time=outbound_departure,
                    arrival_time=outbound_arrival,
                    duration_minutes=outbound_minutes,
                    stops=outbound_stops,
                )
            ]

            if request.trip_type == "ROUND_TRIP" and request.return_date:
                inbound_minutes = outbound_minutes + (8 if index == 1 else 18)
                inbound_departure = datetime.combine(
                    request.return_date,
                    _shift_time(base_time, 95 + ((route_seed + index) % 40)),
                )
                inbound_arrival = inbound_departure + timedelta(minutes=inbound_minutes)
                segments.append(
                    ProviderFlightSegment(
                        segment_id=f"{request.destination}-{request.origin}-IN-{index+1}",
                        origin_code=request.destination,
                        destination_code=request.origin,
                        departure_time=inbound_departure,
                        arrival_time=inbound_arrival,
                        duration_minutes=inbound_minutes,
                        stops=0 if index == 0 else outbound_stops,
                    )
                )

            total_minutes = sum(segment.duration_minutes for segment in segments)
            base_price = 4200 + (route_seed * 37) + (index * 940)
            day_factor = request.departure_date.weekday() * 120
            trip_factor = 1300 if request.trip_type == "ROUND_TRIP" else 0
            duration_factor = int(total_minutes * 2.2)
            traveler_factor = request.travelers * 290
            price = round(
                float(base_price + day_factor + trip_factor + duration_factor + traveler_factor),
                2,
            )

            options.append(
                ProviderFlightRecord(
                    provider_option_id=f"DEMO-{request.origin}-{request.destination}-{index+1}",
                    airline_code=airline[0],
                    airline_name=airline[1],
                    flight_number=f"{airline[0]} {100 + ((route_seed + (index * 11)) % 800)}",
                    price_amount=price,
                    currency="INR",
                    baggage="Cabin 7kg included",
                    segments=segments,
                )
            )

        return ProviderSearchResult(
            source_mode="DEMO",
            provider_id=self.provider_id,
            provider_name=self.provider_name,
            options=options,
            warnings=[
                "Demo mode is active. Flight options are deterministic sample data.",
            ],
        )


def _route_seed(origin: str, destination: str) -> int:
    return sum(ord(char) for char in f"{origin}-{destination}") % 97


def _shift_time(base: time, minutes: int) -> time:
    shifted = datetime.combine(date(2026, 1, 1), base) + timedelta(minutes=minutes)
    return shifted.time()

