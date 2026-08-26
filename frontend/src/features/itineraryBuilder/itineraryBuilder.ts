import type { DecisionBrief } from "../decisionBrief/decisionBrief";
import type { MultiCityTripOption, TripOption } from "../../types/trips";
import {
  ITINERARY_SCHEMA_VERSION,
  type BuildMultiCityItineraryInput,
  type BuildSingleTripItineraryInput,
  type ItineraryDay,
  type SavedItineraryDefinition,
} from "./types";

export function buildSingleTripItinerary(
  input: BuildSingleTripItineraryInput
): SavedItineraryDefinition {
  const option = input.selectedOption;
  const request = input.response.request;
  const origin = option.flight.origin.code;
  const destination = option.flight.destination.code;

  const dates = buildDateRange(request.departure_date, request.return_date);
  const days = buildSingleTripDays(dates, option);

  return {
    id: buildItineraryId(),
    schema_version: ITINERARY_SCHEMA_VERSION,
    scenario_id: input.scenarioId,
    journey_kind: "SINGLE_TRIP",
    trip_name: input.scenarioName,
    origin,
    destinations: [destination],
    start_date: request.departure_date,
    end_date: request.return_date,
    travelers: request.travelers,
    rooms: request.rooms,
    trip_type: request.trip_type,
    selected_plan_id: option.trip_option_id,
    decision_signal: input.brief.primary_label,
    decision_summary: summarizeBrief(input.brief),
    transportation_summary: `${option.flight.airline.name} ${option.flight.flight_number} | ${option.flight.duration_text} | ${option.flight.stops} stop(s)`,
    accommodation_summary: `${option.hotel.property_name} | ${option.stay_summary.city} | ${option.stay_summary.check_in_date} to ${option.stay_summary.check_out_date}`,
    status: "CHOSEN",
    days,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function buildMultiCityItinerary(
  input: BuildMultiCityItineraryInput
): SavedItineraryDefinition {
  const option = input.selectedOption;
  const request = input.response.request;
  const origin = request.legs[0]?.origin_airport_code ?? request.legs[0]?.origin ?? "Unknown";
  const destinations = request.legs.map((item) => item.destination_airport_code ?? item.destination);

  const startDate = request.legs[0]?.departure_date ?? "";
  const endDate =
    request.stays[request.stays.length - 1]?.check_out_date ??
    request.legs[request.legs.length - 1]?.departure_date ??
    startDate;

  const dates = buildDateRange(startDate, endDate);
  const days = buildMultiCityDays(dates, option);

  return {
    id: buildItineraryId(),
    schema_version: ITINERARY_SCHEMA_VERSION,
    scenario_id: input.scenarioId,
    journey_kind: "MULTI_CITY",
    trip_name: input.scenarioName,
    origin,
    destinations,
    start_date: startDate,
    end_date: endDate,
    travelers: request.travelers,
    rooms: request.rooms,
    trip_type: request.trip_type,
    selected_plan_id: option.multi_city_option_id,
    decision_signal: input.brief.primary_label,
    decision_summary: summarizeBrief(input.brief),
    transportation_summary: `${option.legs.length} leg(s) | ${option.legs.reduce((total, leg) => total + leg.flight.stops, 0)} stop(s) total`,
    accommodation_summary: `${option.stays.length} stay(s) across ${new Set(option.stays.map((item) => item.destination_city)).size} destination(s)`,
    status: "CHOSEN",
    days,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function withUpdatedItineraryStatus(
  itinerary: SavedItineraryDefinition,
  status: SavedItineraryDefinition["status"]
): SavedItineraryDefinition {
  return {
    ...itinerary,
    status,
    updated_at: new Date().toISOString(),
  };
}

function buildSingleTripDays(dates: string[], option: TripOption): ItineraryDay[] {
  if (dates.length === 0) {
    return [];
  }

  return dates.map((date, index) => {
    const dayNumber = index + 1;
    const isArrivalDay = index === 0;
    const isDepartureDay = index === dates.length - 1;
    const items: string[] = [];

    if (isArrivalDay) {
      items.push(
        `Arrival flight: ${option.flight.origin.code} to ${option.flight.destination.code} (${option.flight.airline.name} ${option.flight.flight_number})`
      );
      items.push(`Known travel duration: ${option.flight.duration_text}`);
      items.push(
        `Accommodation check-in window starts ${option.stay_summary.check_in_date} at ${option.hotel.property_name}`
      );
    } else if (isDepartureDay) {
      items.push(`Accommodation stay ends on ${option.stay_summary.check_out_date}`);
      items.push(
        "Return travel details are shown only when available in canonical planning data."
      );
    } else {
      items.push(`Trip day in ${option.stay_summary.city}.`);
      items.push("No additional scheduled transport changes captured for this day.");
    }

    return {
      day_number: dayNumber,
      date,
      title: isArrivalDay ? "Arrival" : isDepartureDay ? "Departure" : "Trip day",
      items,
    };
  });
}

function buildMultiCityDays(dates: string[], option: MultiCityTripOption): ItineraryDay[] {
  if (dates.length === 0) {
    return [];
  }

  return dates.map((date, index) => {
    const dayNumber = index + 1;
    const items: string[] = [];

    option.legs
      .filter((leg) => leg.departure_date === date)
      .forEach((leg) => {
        items.push(
          `Leg ${leg.sequence}: ${leg.origin_airport_code} to ${leg.destination_airport_code} (${leg.flight.airline.name} ${leg.flight.flight_number})`
        );
      });

    option.stays
      .filter((stay) => stay.check_in_date === date)
      .forEach((stay) => {
        items.push(`Check-in: ${stay.hotel.property_name}, ${stay.destination_city}`);
      });

    option.stays
      .filter((stay) => stay.check_out_date === date)
      .forEach((stay) => {
        items.push(`Check-out: ${stay.hotel.property_name}, ${stay.destination_city}`);
      });

    if (items.length === 0) {
      items.push("No scheduled travel or stay transitions captured for this day.");
    }

    return {
      day_number: dayNumber,
      date,
      title: dayNumber === 1 ? "Journey begins" : "Trip day",
      items,
    };
  });
}

function summarizeBrief(brief: DecisionBrief): string {
  const firstReason = brief.reasons[0]?.statement ?? "No additional decision rationale available.";
  return `${brief.primary_label}. ${firstReason}`;
}

function buildDateRange(startDate: string, endDate: string): string[] {
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return [];
  }

  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    dates.push(formatDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function formatDate(value: Date): string {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildItineraryId(): string {
  return `itinerary_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

