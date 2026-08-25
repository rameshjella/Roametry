import type {
  AvoidPreferenceId,
  PreferenceImportance,
  SoftPreferenceId,
  TravelPreferenceProfile,
} from "../../types/trips";

export const DEFAULT_PREFERENCES: TravelPreferenceProfile = {
  priority: null,
  hard_constraints: {
    maximum_budget_inr: null,
    maximum_flight_stops: null,
    maximum_hotel_nightly_price: null,
    minimum_hotel_rating: null,
    maximum_flight_duration_minutes: null,
    maximum_rooms: null,
  },
  soft_preferences: [],
  avoid_preferences: [],
};

export function hasActivePreferences(profile: TravelPreferenceProfile): boolean {
  const hard = profile.hard_constraints;
  return (
    hard.maximum_budget_inr !== null ||
    hard.maximum_flight_stops !== null ||
    hard.maximum_hotel_nightly_price !== null ||
    hard.minimum_hotel_rating !== null ||
    hard.maximum_flight_duration_minutes !== null ||
    hard.maximum_rooms !== null ||
    profile.soft_preferences.length > 0 ||
    profile.avoid_preferences.length > 0 ||
    profile.priority !== null
  );
}

export function toggleSoftPreference(
  profile: TravelPreferenceProfile,
  preferenceId: SoftPreferenceId,
  checked: boolean,
  importance: PreferenceImportance = "MEDIUM"
): TravelPreferenceProfile {
  const next = profile.soft_preferences.filter((item) => item.preference_id !== preferenceId);
  if (checked) {
    next.push({ preference_id: preferenceId, importance });
  }
  return {
    ...profile,
    soft_preferences: next.sort((a, b) => a.preference_id.localeCompare(b.preference_id)),
  };
}

export function toggleAvoidPreference(
  profile: TravelPreferenceProfile,
  preferenceId: AvoidPreferenceId,
  checked: boolean,
  importance: PreferenceImportance = "MEDIUM"
): TravelPreferenceProfile {
  const next = profile.avoid_preferences.filter((item) => item.preference_id !== preferenceId);
  if (checked) {
    next.push({ preference_id: preferenceId, importance });
  }
  return {
    ...profile,
    avoid_preferences: next.sort((a, b) => a.preference_id.localeCompare(b.preference_id)),
  };
}

