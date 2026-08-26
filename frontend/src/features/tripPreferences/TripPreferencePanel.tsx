import type { ChangeEvent } from "react";

import type { TravelPreferenceProfile } from "../../types/trips";
import {
  toggleAvoidPreference,
  toggleSoftPreference,
} from "./preferenceProfile";

type TripPreferencePanelProps = {
  profile: TravelPreferenceProfile;
  onChange: (next: TravelPreferenceProfile) => void;
  idPrefix?: string;
};

export function TripPreferencePanel({
  profile,
  onChange,
  idPrefix = "pref",
}: TripPreferencePanelProps) {
  const withPrefix = (id: string) => `${idPrefix}-${id}`;

  const onBudgetChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({
      ...profile,
      hard_constraints: {
        ...profile.hard_constraints,
        maximum_budget_inr: event.target.value ? Number(event.target.value) : null,
      },
    });
  };

  const onNumberConstraintChange = (
    key:
      | "maximum_hotel_nightly_price"
      | "minimum_hotel_rating"
      | "maximum_flight_duration_minutes",
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const raw = event.target.value;
    onChange({
      ...profile,
      hard_constraints: {
        ...profile.hard_constraints,
        [key]: raw ? Number(raw) : null,
      },
    });
  };

  return (
    <fieldset className="preferences-panel field-group full">
      <legend>Tell us what matters</legend>
      <p className="status-note preference-intro">
        These controls follow clear ranking rules: MUST filters options, PREFER raises matching options,
        and AVOID lowers options you would rather skip.
      </p>
      <div className="preferences-grid">
        <section aria-label="Must have preferences" className="preferences-block">
          <h4>MUST</h4>
          <p className="status-note">Hard requirement. Options outside these limits are excluded.</p>
          <label htmlFor={withPrefix("budget")}>Maximum budget (INR)</label>
          <input
            id={withPrefix("budget")}
            type="number"
            min={1}
            value={profile.hard_constraints.maximum_budget_inr ?? ""}
            onChange={onBudgetChange}
            placeholder="Optional"
          />

          <label htmlFor={withPrefix("max-stops")}>Maximum stops per flight</label>
          <select
            id={withPrefix("max-stops")}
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

          <label htmlFor={withPrefix("max-duration")}>Maximum flight duration (minutes)</label>
          <input
            id={withPrefix("max-duration")}
            type="number"
            min={1}
            value={profile.hard_constraints.maximum_flight_duration_minutes ?? ""}
            onChange={(event) => onNumberConstraintChange("maximum_flight_duration_minutes", event)}
            placeholder="Optional"
          />

          <label htmlFor={withPrefix("max-nightly")}>Maximum hotel nightly price (INR)</label>
          <input
            id={withPrefix("max-nightly")}
            type="number"
            min={1}
            value={profile.hard_constraints.maximum_hotel_nightly_price ?? ""}
            onChange={(event) => onNumberConstraintChange("maximum_hotel_nightly_price", event)}
            placeholder="Optional"
          />

          <label htmlFor={withPrefix("min-rating")}>Minimum hotel rating</label>
          <input
            id={withPrefix("min-rating")}
            type="number"
            min={1}
            max={5}
            step={0.1}
            value={profile.hard_constraints.minimum_hotel_rating ?? ""}
            onChange={(event) => onNumberConstraintChange("minimum_hotel_rating", event)}
            placeholder="Optional"
          />
        </section>

        <section aria-label="Priority and preferred preferences" className="preferences-block">
          <h4>PREFER</h4>
          <p className="status-note">Positive preference. Matching options rank higher but others remain available.</p>
          <label htmlFor={withPrefix("priority")}>Priority</label>
          <select
            id={withPrefix("priority")}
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
            id={withPrefix("fewer-stops")}
            label="Fewer stops"
            checked={profile.soft_preferences.some((item) => item.preference_id === "FEWER_STOPS")}
            onChange={(checked) => onChange(toggleSoftPreference(profile, "FEWER_STOPS", checked))}
          />
          <PreferenceCheckbox
            id={withPrefix("shorter-flight")}
            label="Shorter flights"
            checked={profile.soft_preferences.some((item) => item.preference_id === "SHORTER_FLIGHT")}
            onChange={(checked) => onChange(toggleSoftPreference(profile, "SHORTER_FLIGHT", checked))}
          />
          <PreferenceCheckbox
            id={withPrefix("lower-hotel")}
            label="Lower hotel cost"
            checked={profile.soft_preferences.some((item) => item.preference_id === "LOWER_HOTEL_COST")}
            onChange={(checked) => onChange(toggleSoftPreference(profile, "LOWER_HOTEL_COST", checked))}
          />
          <PreferenceCheckbox
            id={withPrefix("better-rating")}
            label="Better hotel quality"
            checked={profile.soft_preferences.some((item) => item.preference_id === "HIGHER_HOTEL_RATING")}
            onChange={(checked) => onChange(toggleSoftPreference(profile, "HIGHER_HOTEL_RATING", checked))}
          />
        </section>

        <section aria-label="Avoid preferences" className="preferences-block">
          <h4>AVOID</h4>
          <p className="status-note">Negative preference. Matching options are still allowed but rank lower when possible.</p>
          <PreferenceCheckbox
            id={withPrefix("avoid-stops")}
            label="Flight stops"
            checked={profile.avoid_preferences.some((item) => item.preference_id === "AVOID_STOPS")}
            onChange={(checked) => onChange(toggleAvoidPreference(profile, "AVOID_STOPS", checked))}
          />
          <PreferenceCheckbox
            id={withPrefix("avoid-long")}
            label="Long flights"
            checked={profile.avoid_preferences.some((item) => item.preference_id === "AVOID_LONG_FLIGHTS")}
            onChange={(checked) => onChange(toggleAvoidPreference(profile, "AVOID_LONG_FLIGHTS", checked))}
          />
          <PreferenceCheckbox
            id={withPrefix("avoid-expensive-hotel")}
            label="Expensive hotels"
            checked={profile.avoid_preferences.some((item) => item.preference_id === "AVOID_EXPENSIVE_HOTELS")}
            onChange={(checked) =>
              onChange(toggleAvoidPreference(profile, "AVOID_EXPENSIVE_HOTELS", checked))
            }
          />
          <PreferenceCheckbox
            id={withPrefix("avoid-overnight")}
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
