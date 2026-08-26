import type { TravelPreferenceProfile } from "../../types/trips";

const SOFT_LABELS: Record<string, string> = {
  FEWER_STOPS: "fewer stops",
  SHORTER_FLIGHT: "shorter flights",
  LOWER_HOTEL_COST: "lower hotel cost",
  HIGHER_HOTEL_RATING: "better hotel quality",
};

const AVOID_LABELS: Record<string, string> = {
  AVOID_STOPS: "flight stops",
  AVOID_LONG_FLIGHTS: "long flights",
  AVOID_EXPENSIVE_HOTELS: "expensive hotels",
  AVOID_OVERNIGHT_FLIGHTS: "overnight flights",
};

export type PreferenceSummary = {
  must: string[];
  prefer: string[];
  avoid: string[];
};

export function summarizePreferences(profile: TravelPreferenceProfile): PreferenceSummary {
  const must: string[] = [];
  const hard = profile.hard_constraints;

  if (hard.maximum_budget_inr !== null) {
    must.push(`total budget up to INR ${Math.round(hard.maximum_budget_inr).toLocaleString()}`);
  }
  if (hard.maximum_flight_stops !== null) {
    must.push(`maximum ${hard.maximum_flight_stops} stop(s) per flight`);
  }
  if (hard.maximum_flight_duration_minutes !== null) {
    must.push(`flight duration up to ${Math.round(hard.maximum_flight_duration_minutes)} minutes`);
  }
  if (hard.maximum_hotel_nightly_price !== null) {
    must.push(
      `hotel nightly price up to INR ${Math.round(hard.maximum_hotel_nightly_price).toLocaleString()}`
    );
  }
  if (hard.minimum_hotel_rating !== null) {
    must.push(`hotel rating at least ${hard.minimum_hotel_rating.toFixed(1)}`);
  }

  const prefer = profile.soft_preferences
    .map((item) => SOFT_LABELS[item.preference_id] ?? item.preference_id.toLowerCase())
    .sort((a, b) => a.localeCompare(b));

  if (profile.priority) {
    prefer.unshift(`priority: ${profile.priority.toLowerCase().replaceAll("_", " ")}`);
  }

  const avoid = profile.avoid_preferences
    .map((item) => AVOID_LABELS[item.preference_id] ?? item.preference_id.toLowerCase())
    .sort((a, b) => a.localeCompare(b));

  return { must, prefer, avoid };
}

