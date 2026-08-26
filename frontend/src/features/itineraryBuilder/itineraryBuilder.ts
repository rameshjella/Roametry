import type { DecisionBrief } from "../decisionBrief/decisionBrief";
import type { MultiCityTripOption, TripOption } from "../../types/trips";
import {
  ITINERARY_SCHEMA_VERSION,
  type BuildMultiCityItineraryInput,
  type BuildSingleTripItineraryInput,
  type ItineraryDay,
  type ItineraryDayEvent,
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
    const events: ItineraryDayEvent[] = [];

    if (isArrivalDay) {
      events.push(
        event(
          dayNumber,
          "arrival-flight",
          "CONFIRMED",
          "Selected transportation",
          `${option.flight.origin.code} to ${option.flight.destination.code} (${option.flight.airline.name} ${option.flight.flight_number}), ${option.flight.duration_text}, ${option.flight.stops} stop(s)`
        )
      );
      events.push(
        event(
          dayNumber,
          "check-in",
          "CONFIRMED",
          "Accommodation",
          `Check-in starts ${option.stay_summary.check_in_date} at ${option.hotel.property_name}`
        )
      );
      events.push(
        event(
          dayNumber,
          "trip-context",
          "USER_PROVIDED",
          "Trip context",
          `Stay city ${option.stay_summary.city}, ${option.stay_summary.nights} night(s)`
        )
      );
    } else if (isDepartureDay) {
      events.push(
        event(
          dayNumber,
          "check-out",
          "CONFIRMED",
          "Accommodation",
          `Stay checkout date ${option.stay_summary.check_out_date} at ${option.hotel.property_name}`
        )
      );
      events.push(
        event(
          dayNumber,
          "return-travel",
          "UNAVAILABLE",
          "Return transportation",
          "Return-leg details are unavailable in the current canonical payload."
        )
      );
    } else {
      events.push(
        event(
          dayNumber,
          "stay-day",
          "CONFIRMED",
          "Accommodation",
          `Planned stay at ${option.hotel.property_name} in ${option.stay_summary.city}`
        )
      );
      events.push(
        event(
          dayNumber,
          "placeholder",
          "PLACEHOLDER",
          "Planning placeholder",
          "Add day plans or activities once you decide specific bookings."
        )
      );
    }

    return {
      day_number: dayNumber,
      date,
      title: isArrivalDay ? "Arrival" : isDepartureDay ? "Departure" : "Trip day",
      location: option.stay_summary.city,
      events,
    };
  });
}

function buildMultiCityDays(dates: string[], option: MultiCityTripOption): ItineraryDay[] {
  if (dates.length === 0) {
    return [];
  }

  return dates.map((date, index) => {
    const dayNumber = index + 1;
    const events: ItineraryDayEvent[] = [];
    const transitionLegs = option.legs
      .filter((leg) => leg.departure_date === date)
      .sort((left, right) => left.sequence - right.sequence);
    const checkIns = option.stays
      .filter((stay) => stay.check_in_date === date)
      .sort((left, right) => left.sequence - right.sequence);
    const checkOuts = option.stays
      .filter((stay) => stay.check_out_date === date)
      .sort((left, right) => left.sequence - right.sequence);

    transitionLegs.forEach((leg) => {
      events.push(
        event(
          dayNumber,
          `leg-${leg.sequence}`,
          "CONFIRMED",
          "City transition",
          `Leg ${leg.sequence}: ${leg.origin_airport_code} to ${leg.destination_airport_code} (${leg.flight.airline.name} ${leg.flight.flight_number}), ${leg.flight.duration_text}, ${leg.flight.stops} stop(s)`
        )
      );
    });

    checkIns.forEach((stay) => {
      events.push(
        event(
          dayNumber,
          `stay-in-${stay.sequence}`,
          "CONFIRMED",
          "Accommodation check-in",
          `${stay.hotel.property_name}, ${stay.destination_city}`
        )
      );
    });

    checkOuts.forEach((stay) => {
      events.push(
        event(
          dayNumber,
          `stay-out-${stay.sequence}`,
          "CONFIRMED",
          "Accommodation check-out",
          `${stay.hotel.property_name}, ${stay.destination_city}`
        )
      );
    });

    if (events.length === 0) {
      events.push(
        event(
          dayNumber,
          "placeholder",
          "PLACEHOLDER",
          "Planning placeholder",
          "No confirmed city transition or stay transition for this day yet."
        )
      );
    }

    events.push(
      event(
        dayNumber,
        "trip-context",
        "USER_PROVIDED",
        "Trip context",
        `Multi-city journey day ${dayNumber} based on selected route ${option.route}`
      )
    );

    return {
      day_number: dayNumber,
      date,
      title:
        transitionLegs.length > 0
          ? "Travel day"
          : dayNumber === 1
            ? "Journey begins"
            : "Trip day",
      location: resolveMultiCityLocation(date, option),
      events,
    };
  });
}

function resolveMultiCityLocation(date: string, option: MultiCityTripOption): string {
  const activeStay = option.stays.find(
    (stay) => date >= stay.check_in_date && date < stay.check_out_date
  );
  if (activeStay) {
    return activeStay.destination_city;
  }

  const transition = option.legs.find((leg) => leg.departure_date === date);
  if (transition) {
    return `${transition.origin_airport_code} to ${transition.destination_airport_code}`;
  }

  return "Location not yet confirmed";
}

function event(
  dayNumber: number,
  suffix: string,
  kind: ItineraryDayEvent["kind"],
  title: string,
  detail: string
): ItineraryDayEvent {
  return {
    id: `d${dayNumber}-${suffix}`,
    kind,
    title,
    detail,
  };
}

function summarizeBrief(brief: DecisionBrief): string {
  const firstReason = brief.reasons[0]?.statement ?? "No additional decision rationale available.";
  const matched =
    brief.matched_preferences.length > 0
      ? `Matched: ${brief.matched_preferences.slice(0, 2).join(", ")}.`
      : "No explicit matched preference signals were captured.";
  const avoidEffect =
    brief.penalized_preferences.length > 0
      ? `Avoid penalties: ${brief.penalized_preferences.slice(0, 2).join(", ")}.`
      : "";
  return `${brief.primary_label}. ${firstReason} ${matched} ${avoidEffect}`.trim();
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

