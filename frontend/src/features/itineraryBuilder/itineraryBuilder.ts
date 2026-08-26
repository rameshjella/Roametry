import type { DecisionBrief } from "../decisionBrief/decisionBrief";
import type { DestinationActivityRecord } from "../../types/destinations";
import type { MultiCityTripOption, TripOption, TravelPreferenceProfile } from "../../types/trips";
import {
  ITINERARY_SCHEMA_VERSION,
  type BuildMultiCityItineraryInput,
  type BuildSingleTripItineraryInput,
  type ItineraryDay,
  type ItineraryDayEvent,
  type ItineraryDayGeography,
  type ItineraryGeographicOverview,
  type ItineraryMapPoint,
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
  const planContext = buildSingleTripDays(
    dates,
    option,
    input.activityContext?.activity_results ?? [],
    input.destinationContext ?? null,
    input.preferences,
    input.brief
  );
  const days = planContext.days;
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
    provenance_notes: buildSingleTripProvenanceNotes(input, planContext),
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
    destination_context: input.destinationContext ?? null,
    plan_explanation: planContext.explanation,
    map_points: planContext.mapPoints,
    day_geography: planContext.dayGeography,
    geographic_overview: planContext.geographicOverview,
    activity_provenance: {
      source_mode: input.activityContext?.provenance.source_mode ?? "UNAVAILABLE",
      provider_name:
        input.activityContext?.provenance.provider_name ?? "Destination activity service",
      freshness: input.activityContext?.provenance.freshness ?? "UNAVAILABLE",
      status: input.activityContext?.status ?? "UNAVAILABLE",
      message:
        input.activityContext?.message ??
        "Destination activity details are unavailable from the current source.",
    },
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

function buildSingleTripDays(
  dates: string[],
  option: TripOption,
  activities: DestinationActivityRecord[],
  destinationContext: BuildSingleTripItineraryInput["destinationContext"],
  preferences: TravelPreferenceProfile | undefined,
  brief: DecisionBrief
): {
  days: ItineraryDay[];
  mapPoints: SavedItineraryDefinition["map_points"];
  dayGeography: ItineraryDayGeography[];
  geographicOverview: ItineraryGeographicOverview;
  explanation: SavedItineraryDefinition["plan_explanation"];
} {
  if (dates.length === 0) {
    return {
      days: [],
      mapPoints: [],
      dayGeography: [],
      geographicOverview: {
        status: "UNAVAILABLE",
        fit: "UNAVAILABLE",
        total_stops: 0,
        mapped_stops: 0,
        missing_coordinate_stops: 0,
        total_sequence_distance_km: null,
        max_day_spread_km: null,
        days_with_backtracking: [],
        tradeoff_notes: ["No trip dates were available, so geographic analysis could not run."],
      },
      explanation: {
        why: [],
        tradeoffs: [],
        assumptions: ["Trip date range is unavailable, so a daily itinerary cannot be generated."],
      },
    };
  }

  const pace = resolveDailyPace(preferences);
  const sortedActivities = sortActivitiesBySignal(activities, preferences);
  const schedulePool = [...sortedActivities];
  const usedActivityIds = new Set<string>();
  const mapPoints: NonNullable<SavedItineraryDefinition["map_points"]> = [];
  let sequenceCounter = 1;

  const days = dates.map((date, index) => {
    const dayNumber = index + 1;
    const isArrivalDay = index === 0;
    const isDepartureDay = index === dates.length - 1;
    const stopLimit = isArrivalDay || isDepartureDay ? Math.max(1, pace - 1) : pace;
    const dayActivities = takeDayActivities(schedulePool, stopLimit, usedActivityIds);
    const events: ItineraryDayEvent[] = [];

    if (isArrivalDay) {
      events.push(
        event(
          dayNumber,
          "arrival-flight",
          "CONFIRMED",
          "Arrival",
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
    }

    if (dayActivities.length > 0) {
      dayActivities.forEach((activity, activityIndex) => {
        const slot = ["Morning", "Afternoon", "Evening"][activityIndex] ?? `Stop ${activityIndex + 1}`;
        events.push(
          event(
            dayNumber,
            `activity-${activityIndex + 1}`,
            "CONFIRMED",
            slot,
            buildActivityLine(activity),
            {
              name: activity.name,
              category: activity.category,
              latitude: activity.latitude,
              longitude: activity.longitude,
              distance_from_center_km: activity.distance_from_center_km,
              source: activity.source,
              source_url: activity.source_url,
            }
          )
        );
        if (activity.latitude !== null && activity.longitude !== null) {
          const pointId = `${dayNumber}-${activity.id}`;
          mapPoints.push({
            id: pointId,
            event_id: `d${dayNumber}-activity-${activityIndex + 1}`,
            sequence: sequenceCounter,
            day_number: dayNumber,
            label: activity.name,
            latitude: activity.latitude,
            longitude: activity.longitude,
            category: activity.category,
            source: activity.source,
            source_url: activity.source_url,
          });
          sequenceCounter += 1;
        }
      });
    } else {
      events.push(
        event(
          dayNumber,
          "activity-unavailable",
          "UNAVAILABLE",
          "Activity details",
          "No destination activity details were available from the provider for this day."
        )
      );
      events.push(
        event(
          dayNumber,
          "free-window",
          "USER_PROVIDED",
          "Flexible window",
          "Use this time for self-guided exploration near your stay area."
        )
      );
    }

    if (isDepartureDay) {
      events.push(
        event(
          dayNumber,
          "check-out",
          "CONFIRMED",
          "Accommodation",
          `Check-out date ${option.stay_summary.check_out_date} at ${option.hotel.property_name}`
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
    }

    return {
      day_number: dayNumber,
      date,
      title: isArrivalDay ? "Arrival and orientation" : isDepartureDay ? "Wrap-up and departure" : "Exploration day",
      location: option.stay_summary.city,
      events,
      summary: {
        purpose: dayPurpose(isArrivalDay, isDepartureDay, dayActivities),
        intensity: dayIntensity(dayActivities.length),
        areas_covered: uniqueLines(dayActivities.map((item) => item.city_or_locality || item.region || item.country || option.stay_summary.city)).slice(0, 3),
        tradeoffs: dayActivities.length >= 3
          ? ["Denser day with less unstructured time."]
          : ["More flexibility, with fewer scheduled stops."],
      },
    };
  });

  if (
    mapPoints.length === 0 &&
    typeof destinationContext?.latitude === "number" &&
    typeof destinationContext?.longitude === "number" &&
    days.length > 0
  ) {
    mapPoints.push({
      id: "destination-center",
      event_id: "d1-arrival-flight",
      sequence: 1,
      day_number: 1,
      label: destinationContext.name,
      latitude: destinationContext.latitude,
      longitude: destinationContext.longitude,
      category: "destination",
      source: destinationContext.source,
      source_url: null,
    });
  }

  const dayGeography = buildDayGeography(days, mapPoints);
  const geographicOverview = buildGeographicOverview(dayGeography);

  return {
    days,
    mapPoints,
    dayGeography,
    geographicOverview,
    explanation: {
      why: uniqueLines([
        brief.personalization.headline,
        brief.matched_preferences[0] ? `Matched preference: ${brief.matched_preferences[0]}.` : "",
        mapPoints.length > 1 ? "Activities are ordered by distance where coordinates were available." : "",
      ]),
      tradeoffs: uniqueLines([
        ...brief.tradeoffs.map((item) => item.statement),
        mapPoints.length === 0 ? "Geographic clustering is limited because activity coordinates were unavailable." : "",
        ...geographicOverview.tradeoff_notes,
      ]),
      assumptions: [
        "Travel effort is estimated using straight-line distance from available coordinates.",
        "Opening hours and live availability are not guaranteed by the current provider payload.",
      ],
    },
  };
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
  detail: string,
  place?: ItineraryDayEvent["place"]
): ItineraryDayEvent {
  return {
    id: `d${dayNumber}-${suffix}`,
    kind,
    title,
    detail,
    ...(place ? { place } : {}),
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

function buildSingleTripProvenanceNotes(
  input: BuildSingleTripItineraryInput,
  planContext: {
    mapPoints: SavedItineraryDefinition["map_points"];
    geographicOverview?: SavedItineraryDefinition["geographic_overview"];
    explanation: SavedItineraryDefinition["plan_explanation"];
  }
): string[] {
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
  if (input.activityContext) {
    notes.push(
      `Activity source: ${input.activityContext.provenance.provider_name} (${input.activityContext.provenance.source_mode}, ${input.activityContext.provenance.freshness}).`
    );
    notes.push(`Activity status: ${input.activityContext.status}.`);
  } else {
    notes.push("Activity source: unavailable for this itinerary build.");
  }
  if ((planContext.mapPoints ?? []).length > 0) {
    notes.push("Geographic ordering used available coordinates for itinerary sequencing.");
  } else {
    notes.push("Geographic ordering was limited because no activity coordinates were available.");
  }
  if (planContext.geographicOverview) {
    notes.push(
      `Geographic fit: ${planContext.geographicOverview.fit}. ` +
        `Mapped stops ${planContext.geographicOverview.mapped_stops}/${planContext.geographicOverview.total_stops}.`
    );
  }
  notes.push(
    "This brief captures planning data only. Booking confirmations, ticketing, payments, and live availability are not included."
  );
  notes.push(...(planContext.explanation?.assumptions ?? []));
  return notes;
}

function buildDayGeography(
  days: ItineraryDay[],
  mapPoints: NonNullable<SavedItineraryDefinition["map_points"]>
): ItineraryDayGeography[] {
  const pointsByDay = new Map<number, ItineraryMapPoint[]>();
  mapPoints.forEach((point) => {
    const current = pointsByDay.get(point.day_number) ?? [];
    current.push(point);
    pointsByDay.set(point.day_number, current);
  });

  return days.map((day) => {
    const dayPoints = (pointsByDay.get(day.day_number) ?? []).sort((a, b) => a.sequence - b.sequence);
    const stopEvents = day.events.filter((item) => item.place);
    const mappedStopCount = dayPoints.length;
    const stopCount = stopEvents.length;
    const missingCoordinateCount = Math.max(0, stopCount - mappedStopCount);
    const spreadKm = dayPoints.length >= 2 ? maxSpreadKm(dayPoints) : null;
    const sequenceDistanceKm = dayPoints.length >= 2 ? calculateSequenceDistanceKm(dayPoints) : null;
    const clusterCount = dayPoints.length > 0 ? clusterCountWithinThreshold(dayPoints, 3.0) : 0;
    const backtracking = hasBacktracking(dayPoints, 2.2);

    const summary =
      mappedStopCount === 0
        ? "No reliable coordinates were available for today."
        : backtracking
          ? `Possible backtracking detected across ${mappedStopCount} mapped stops.`
          : clusterCount <= 1
            ? `Stops are tightly grouped in one area (${mappedStopCount} mapped stops).`
            : `Stops cover ${clusterCount} nearby area clusters.`;

    return {
      day_number: day.day_number,
      stop_count: stopCount,
      mapped_stop_count: mappedStopCount,
      missing_coordinate_count: missingCoordinateCount,
      cluster_count: clusterCount,
      sequence_distance_km: sequenceDistanceKm,
      spread_km: spreadKm,
      possible_backtracking: backtracking,
      summary,
    };
  });
}

function buildGeographicOverview(dayGeography: ItineraryDayGeography[]): ItineraryGeographicOverview {
  const totalStops = dayGeography.reduce((total, day) => total + day.stop_count, 0);
  const mappedStops = dayGeography.reduce((total, day) => total + day.mapped_stop_count, 0);
  const normalizedTotalStops = Math.max(totalStops, mappedStops);
  const missingCoordinateStops = Math.max(0, normalizedTotalStops - mappedStops);
  const distanceByDay = dayGeography
    .map((item) => item.sequence_distance_km)
    .filter((item): item is number => typeof item === "number");
  const spreadByDay = dayGeography
    .map((item) => item.spread_km)
    .filter((item): item is number => typeof item === "number");
  const daysWithBacktracking = dayGeography
    .filter((item) => item.possible_backtracking)
    .map((item) => item.day_number);

  const totalSequenceDistanceKm =
    distanceByDay.length > 0 ? round2(distanceByDay.reduce((total, value) => total + value, 0)) : null;
  const maxDaySpreadKm = spreadByDay.length > 0 ? round2(Math.max(...spreadByDay)) : null;

  let status: ItineraryGeographicOverview["status"] = "AVAILABLE";
  if (mappedStops === 0) {
    status = totalStops > 0 ? "NO_COORDINATES" : "UNAVAILABLE";
  } else if (missingCoordinateStops > 0) {
    status = "PARTIAL";
  }

  const fit = geographicFit(totalSequenceDistanceKm, maxDaySpreadKm, daysWithBacktracking.length, mappedStops);
  const tradeoffNotes: string[] = [];
  if (status === "NO_COORDINATES") {
    tradeoffNotes.push("Some planned stops do not include reliable coordinates.");
  }
  if (daysWithBacktracking.length > 0) {
    tradeoffNotes.push(
      `Possible backtracking on day ${daysWithBacktracking.join(", day ")}.`
    );
  }
  if (maxDaySpreadKm !== null && maxDaySpreadKm > 10) {
    tradeoffNotes.push("At least one day has high geographic spread, which may increase travel effort.");
  }
  if (tradeoffNotes.length === 0 && mappedStops > 0) {
    tradeoffNotes.push("Mapped stops are reasonably grouped for this plan.");
  }

  return {
    status,
    fit,
    total_stops: normalizedTotalStops,
    mapped_stops: mappedStops,
    missing_coordinate_stops: missingCoordinateStops,
    total_sequence_distance_km: totalSequenceDistanceKm,
    max_day_spread_km: maxDaySpreadKm,
    days_with_backtracking: daysWithBacktracking,
    tradeoff_notes: tradeoffNotes,
  };
}

function geographicFit(
  totalSequenceDistanceKm: number | null,
  maxDaySpreadKm: number | null,
  backtrackingDays: number,
  mappedStops: number
): ItineraryGeographicOverview["fit"] {
  if (mappedStops < 2 || totalSequenceDistanceKm === null || maxDaySpreadKm === null) {
    return "UNAVAILABLE";
  }
  if (totalSequenceDistanceKm <= 8 && maxDaySpreadKm <= 6 && backtrackingDays === 0) {
    return "HIGH";
  }
  if (totalSequenceDistanceKm <= 16 && maxDaySpreadKm <= 12 && backtrackingDays <= 1) {
    return "MEDIUM";
  }
  return "LOW";
}

function calculateSequenceDistanceKm(points: ItineraryMapPoint[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    total += haversineKm(points[index - 1], points[index]);
  }
  return round2(total);
}

function maxSpreadKm(points: ItineraryMapPoint[]): number {
  let maxDistance = 0;
  for (let left = 0; left < points.length; left += 1) {
    for (let right = left + 1; right < points.length; right += 1) {
      maxDistance = Math.max(maxDistance, haversineKm(points[left], points[right]));
    }
  }
  return round2(maxDistance);
}

function clusterCountWithinThreshold(points: ItineraryMapPoint[], thresholdKm: number): number {
  const sorted = [...points].sort((a, b) => a.sequence - b.sequence);
  const clusters: ItineraryMapPoint[] = [];
  for (const point of sorted) {
    const nearest = clusters.find((center) => haversineKm(center, point) <= thresholdKm);
    if (!nearest) {
      clusters.push(point);
    }
  }
  return clusters.length;
}

function hasBacktracking(points: ItineraryMapPoint[], thresholdKm: number): boolean {
  if (points.length < 3) {
    return false;
  }
  const clusterIndexes: number[] = [];
  const centers: ItineraryMapPoint[] = [];
  points
    .slice()
    .sort((a, b) => a.sequence - b.sequence)
    .forEach((point) => {
      const existingIndex = centers.findIndex((center) => haversineKm(center, point) <= thresholdKm);
      if (existingIndex >= 0) {
        clusterIndexes.push(existingIndex);
      } else {
        centers.push(point);
        clusterIndexes.push(centers.length - 1);
      }
    });

  for (let index = 2; index < clusterIndexes.length; index += 1) {
    const current = clusterIndexes[index];
    const previous = clusterIndexes[index - 1];
    const first = clusterIndexes[index - 2];
    if (first === current && first !== previous) {
      return true;
    }
  }
  return false;
}

function haversineKm(
  first: { latitude: number; longitude: number },
  second: { latitude: number; longitude: number }
): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(second.latitude - first.latitude);
  const dLon = toRadians(second.longitude - first.longitude);
  const lat1 = toRadians(first.latitude);
  const lat2 = toRadians(second.latitude);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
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

function uniqueLines(lines: string[]): string[] {
  return [...new Set(lines.map((item) => item.trim()).filter(Boolean))];
}

function resolveDailyPace(preferences: TravelPreferenceProfile | undefined): number {
  if (!preferences) {
    return 3;
  }
  if (preferences.priority === "COMFORT") {
    return 2;
  }
  if (preferences.priority === "LOWEST_COST") {
    return 4;
  }
  if (preferences.soft_preferences.some((item) => item.preference_id === "FEWER_STOPS")) {
    return 2;
  }
  return 3;
}

function sortActivitiesBySignal(
  activities: DestinationActivityRecord[],
  preferences: TravelPreferenceProfile | undefined
): DestinationActivityRecord[] {
  const preferredCategories = new Set<string>();
  if (preferences?.soft_preferences.some((item) => item.preference_id === "COMFORT")) {
    preferredCategories.add("nature");
  }
  if (preferences?.soft_preferences.some((item) => item.preference_id === "BEST_VALUE")) {
    preferredCategories.add("food");
  }
  if (preferences?.soft_preferences.some((item) => item.preference_id === "BETTER_LOCATION")) {
    preferredCategories.add("culture");
  }

  return [...activities].sort((left, right) => {
    const leftPreferred = preferredCategories.has(left.category) ? 0 : 1;
    const rightPreferred = preferredCategories.has(right.category) ? 0 : 1;
    if (leftPreferred !== rightPreferred) {
      return leftPreferred - rightPreferred;
    }
    const leftDistance = left.distance_from_center_km ?? Number.POSITIVE_INFINITY;
    const rightDistance = right.distance_from_center_km ?? Number.POSITIVE_INFINITY;
    if (leftDistance !== rightDistance) {
      return leftDistance - rightDistance;
    }
    if (left.category !== right.category) {
      return left.category.localeCompare(right.category);
    }
    if (left.name !== right.name) {
      return left.name.localeCompare(right.name);
    }
    return left.source_id.localeCompare(right.source_id);
  });
}

function takeDayActivities(
  pool: DestinationActivityRecord[],
  count: number,
  usedActivityIds: Set<string>
): DestinationActivityRecord[] {
  const selected: DestinationActivityRecord[] = [];
  for (const item of pool) {
    if (selected.length >= count) {
      break;
    }
    if (usedActivityIds.has(item.id)) {
      continue;
    }
    usedActivityIds.add(item.id);
    selected.push(item);
  }

  if (selected.length >= count || pool.length === 0) {
    return selected;
  }

  for (const item of pool) {
    if (selected.length >= count) {
      break;
    }
    selected.push(item);
  }
  return selected;
}

function buildActivityLine(activity: DestinationActivityRecord): string {
  const distance =
    activity.distance_from_center_km !== null
      ? `about ${activity.distance_from_center_km.toFixed(1)} km from destination center`
      : "distance unavailable from current source";
  return `${activity.name} (${activity.category}). ${distance}. Source: ${activity.source}.`;
}

function dayPurpose(
  isArrivalDay: boolean,
  isDepartureDay: boolean,
  activities: DestinationActivityRecord[]
): string {
  if (isArrivalDay) {
    return "Arrival, orientation, and nearby highlights.";
  }
  if (isDepartureDay) {
    return "Final visits with departure buffer.";
  }
  const topCategory = activities[0]?.category;
  if (topCategory) {
    return `Core ${topCategory} exploration with geographically nearby stops.`;
  }
  return "Flexible exploration day.";
}

function dayIntensity(stopCount: number): "LIGHT" | "BALANCED" | "FULL" {
  if (stopCount <= 1) {
    return "LIGHT";
  }
  if (stopCount === 2) {
    return "BALANCED";
  }
  return "FULL";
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

