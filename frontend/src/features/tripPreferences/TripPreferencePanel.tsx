import type { ChangeEvent } from "react";

import type { TravelPreferenceProfile } from "../../types/trips";
import {
  toggleAvoidPreference,
  toggleSoftPreference,
} from "./preferenceProfile";

type TripPreferencePanelProps = {
  profile: TravelPreferenceProfile;
  onChange: (next: TravelPreferenceProfile) => void;
};

export function TripPreferencePanel({ profile, onChange }: TripPreferencePanelProps) {
  const onBudgetChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({
      ...profile,
      hard_constraints: {
        ...profile.hard_constraints,
        maximum_budget_inr: event.target.value ? Number(event.target.value) : null,
      },
    });
  };

  return (
    <fieldset className="preferences-panel field-group full">
      <legend>Refine your trip</legend>
      <div className="preferences-grid">
        <section aria-label="Must have preferences" className="preferences-block">
          <h4>Must have</h4>
          <label htmlFor="pref-budget">Maximum budget (INR)</label>
          <input
            id="pref-budget"
            type="number"
            min={1}
            value={profile.hard_constraints.maximum_budget_inr ?? ""}
            onChange={onBudgetChange}
            placeholder="Optional"
          />

          <label htmlFor="pref-max-stops">Maximum stops per flight</label>
          <select
            id="pref-max-stops"
            value={profile.hard_constraints.maximum_flight_stops ?? ""}
            onChange={(event) =>
              onChange({
                ...profile,
                hard_constraints: {
                  ...profile.hard_constraints,
                  maximum_flight_stops: event.target.value ? Number(event.target.value) : null,
                },
              })
            }
          >
            <option value="">No limit</option>
            <option value="0">Non-stop only</option>
            <option value="1">Up to 1 stop</option>
            <option value="2">Up to 2 stops</option>
          </select>
        </section>

        <section aria-label="Priority and preferred preferences" className="preferences-block">
          <h4>Prefer</h4>
          <label htmlFor="pref-priority">Priority</label>
          <select
            id="pref-priority"
            value={profile.priority ?? ""}
            onChange={(event) =>
              onChange({
                ...profile,
                priority: event.target.value ? (event.target.value as TravelPreferenceProfile["priority"]) : null,
              })
            }
          >
            <option value="">Use planner priority</option>
            <option value="LOWEST_COST">Lowest cost</option>
            <option value="BALANCED">Best balance</option>
            <option value="COMFORT">Comfort</option>
            <option value="BEST_VALUE">Best value</option>
          </select>

          <PreferenceCheckbox
            id="pref-fewer-stops"
            label="Fewer stops"
            checked={profile.soft_preferences.some((item) => item.preference_id === "FEWER_STOPS")}
            onChange={(checked) => onChange(toggleSoftPreference(profile, "FEWER_STOPS", checked))}
          />
          <PreferenceCheckbox
            id="pref-shorter-flight"
            label="Shorter flights"
            checked={profile.soft_preferences.some((item) => item.preference_id === "SHORTER_FLIGHT")}
            onChange={(checked) => onChange(toggleSoftPreference(profile, "SHORTER_FLIGHT", checked))}
          />
          <PreferenceCheckbox
            id="pref-lower-hotel"
            label="Lower hotel cost"
            checked={profile.soft_preferences.some((item) => item.preference_id === "LOWER_HOTEL_COST")}
            onChange={(checked) => onChange(toggleSoftPreference(profile, "LOWER_HOTEL_COST", checked))}
          />
          <PreferenceCheckbox
            id="pref-better-rating"
            label="Better hotel quality"
            checked={profile.soft_preferences.some((item) => item.preference_id === "HIGHER_HOTEL_RATING")}
            onChange={(checked) => onChange(toggleSoftPreference(profile, "HIGHER_HOTEL_RATING", checked))}
          />
        </section>

        <section aria-label="Avoid preferences" className="preferences-block">
          <h4>Avoid</h4>
          <PreferenceCheckbox
            id="avoid-stops"
            label="Flight stops"
            checked={profile.avoid_preferences.some((item) => item.preference_id === "AVOID_STOPS")}
            onChange={(checked) => onChange(toggleAvoidPreference(profile, "AVOID_STOPS", checked))}
          />
          <PreferenceCheckbox
            id="avoid-long"
            label="Long flights"
            checked={profile.avoid_preferences.some((item) => item.preference_id === "AVOID_LONG_FLIGHTS")}
            onChange={(checked) => onChange(toggleAvoidPreference(profile, "AVOID_LONG_FLIGHTS", checked))}
          />
          <PreferenceCheckbox
            id="avoid-expensive-hotel"
            label="Expensive hotels"
            checked={profile.avoid_preferences.some((item) => item.preference_id === "AVOID_EXPENSIVE_HOTELS")}
            onChange={(checked) =>
              onChange(toggleAvoidPreference(profile, "AVOID_EXPENSIVE_HOTELS", checked))
            }
          />
          <PreferenceCheckbox
            id="avoid-overnight"
            label="Overnight flights"
            checked={profile.avoid_preferences.some((item) => item.preference_id === "AVOID_OVERNIGHT_FLIGHTS")}
            onChange={(checked) =>
              onChange(toggleAvoidPreference(profile, "AVOID_OVERNIGHT_FLIGHTS", checked))
            }
          />
        </section>
      </div>
    </fieldset>
  );
}

function PreferenceCheckbox({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="preference-checkbox">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

