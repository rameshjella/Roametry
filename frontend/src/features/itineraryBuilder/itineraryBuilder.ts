import type { DecisionBrief } from "../decisionBrief/decisionBrief";
import type { MultiCityTripOption, TripOption } from "../../types/trips";
import {
  ITINERARY_SCHEMA_VERSION,
  type BuildMultiCityItineraryInput,
  type BuildSingleTripItineraryInput,
  type ItineraryDay,
  type ItineraryDayEvent,
  type SavedItineraryDefinition,
  type TripBriefArtifact,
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
  const decisionSummary = summarizeBrief(input.brief);
  const transportationSummary = `${option.flight.airline.name} ${option.flight.flight_number} | ${option.flight.duration_text} | ${option.flight.stops} stop(s)`;
  const accommodationSummary = `${option.hotel.property_name} | ${option.stay_summary.city} | ${option.stay_summary.check_in_date} to ${option.stay_summary.check_out_date}`;
  const tripBrief = buildTripBriefArtifact({
    title: input.scenarioName,
    journey_kind: "SINGLE_TRIP",
    route: `${option.flight.origin.code} -> ${option.flight.destination.code}`,
    start_date: request.departure_date,
    end_date: request.return_date,
    travelers: request.travelers,
    rooms: request.rooms,
    trip_type: request.trip_type,
    selected_transportation: transportationSummary,
    accommodation: accommodationSummary,
    decision_summary: decisionSummary,
    preference_summary: {
      headline: input.brief.personalization.headline,
      details: input.brief.personalization.details,
      matched: input.brief.matched_preferences,
      unmet: input.brief.unmet_preferences,
      penalties: input.brief.penalized_preferences,
    },
    baseline: {
      source_label: input.brief.baseline.source_label,
      summary: input.brief.baseline.summary,
      details: input.brief.baseline.details,
    },
    tradeoffs: input.brief.tradeoffs.map((item) => item.statement),
    caveats: mergeUniqueLines(input.brief.warnings, input.response.warnings),
    provenance_notes: buildSingleTripProvenanceNotes(input),
    days,
  });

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
    decision_summary: decisionSummary,
    transportation_summary: transportationSummary,
    accommodation_summary: accommodationSummary,
    trip_brief: tripBrief,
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
  const decisionSummary = summarizeBrief(input.brief);
  const transportationSummary = `${option.legs.length} leg(s) | ${option.legs.reduce((total, leg) => total + leg.flight.stops, 0)} stop(s) total`;
  const accommodationSummary = `${option.stays.length} stay(s) across ${new Set(option.stays.map((item) => item.destination_city)).size} destination(s)`;
  const tripBrief = buildTripBriefArtifact({
    title: input.scenarioName,
    journey_kind: "MULTI_CITY",
    route: option.route,
    start_date: startDate,
    end_date: endDate,
    travelers: request.travelers,
    rooms: request.rooms,
    trip_type: request.trip_type,
    selected_transportation: transportationSummary,
    accommodation: accommodationSummary,
    decision_summary: decisionSummary,
    preference_summary: {
      headline: input.brief.personalization.headline,
      details: input.brief.personalization.details,
      matched: input.brief.matched_preferences,
      unmet: input.brief.unmet_preferences,
      penalties: input.brief.penalized_preferences,
    },
    baseline: {
      source_label: input.brief.baseline.source_label,
      summary: input.brief.baseline.summary,
      details: input.brief.baseline.details,
    },
    tradeoffs: input.brief.tradeoffs.map((item) => item.statement),
    caveats: mergeUniqueLines(input.brief.warnings, input.response.warnings),
    provenance_notes: buildMultiCityProvenanceNotes(input),
    days,
  });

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
    decision_summary: decisionSummary,
    transportation_summary: transportationSummary,
    accommodation_summary: accommodationSummary,
    trip_brief: tripBrief,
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

function buildTripBriefArtifact(input: TripBriefArtifact): TripBriefArtifact {
  return {
    ...input,
    days: input.days.map((day) => ({
      day_number: day.day_number,
      date: day.date,
      title: day.title,
      location: day.location,
      events: day.events.map((item) => ({
        kind: item.kind,
        title: item.title,
        detail: item.detail,
      })),
    })),
  };
}

function buildSingleTripProvenanceNotes(input: BuildSingleTripItineraryInput): string[] {
  const source = input.response.source;
  const notes = [
    `Source mode: ${source.source_mode}.`,
    `Generated at: ${input.response.metadata.generated_at}.`,
  ];
  if (source.flight_source) {
    notes.push(
      `Flight provider: ${source.flight_source.provider_name} (${source.flight_source.provider_id}, ${source.flight_source.source_mode}).`
    );
  }
  if (source.hotel_source) {
    notes.push(
      `Hotel provider: ${source.hotel_source.provider_name} (${source.hotel_source.provider_id}, ${source.hotel_source.source_mode}).`
    );
  }
  notes.push(
    "This brief captures planning data only. Booking confirmations, ticketing, payments, and live availability are not included."
  );
  return notes;
}

function buildMultiCityProvenanceNotes(input: BuildMultiCityItineraryInput): string[] {
  const source = input.response.source;
  const notes = [
    `Source mode: ${source.source_mode}.`,
    `Generated at: ${input.response.metadata.generated_at}.`,
    `Flight source modes: ${source.flight_source_modes.join(", ") || "Unknown"}.`,
    `Hotel source modes: ${source.hotel_source_modes.join(", ") || "Unknown"}.`,
    "This brief captures planning data only. Booking confirmations, ticketing, payments, and live availability are not included.",
  ];
  return notes;
}

function mergeUniqueLines(...groups: string[][]): string[] {
  const merged = groups.flat().map((item) => item.trim()).filter(Boolean);
  return [...new Set(merged)];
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

