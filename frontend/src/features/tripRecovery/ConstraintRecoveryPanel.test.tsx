import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConstraintRecoveryPanel } from "./ConstraintRecoveryPanel";

const recoveryPayload = {
  slice: "BUILD-15_CONSTRAINT_RECOVERY" as const,
  original_request: {
    journey_kind: "SINGLE_TRIP" as const,
    base_request: {
      origin: "HYD",
      destination: "GOI",
      departure_date: "2026-12-10",
      return_date: "2026-12-13",
      travelers: 2,
      rooms: 1,
      trip_type: "ROUND_TRIP" as const,
    },
    multi_city_request: null,
    preference_profile: {
      priority: "LOWEST_COST" as const,
      hard_constraints: {
        maximum_budget_inr: 100,
        maximum_flight_stops: 0,
        maximum_hotel_nightly_price: null,
        minimum_hotel_rating: null,
        maximum_flight_duration_minutes: null,
        maximum_rooms: null,
      },
      soft_preferences: [],
      avoid_preferences: [],
    },
  },
  original_outcome: {
    journey_kind: "SINGLE_TRIP" as const,
    total_candidates: 3,
    eligible_candidates: 0,
    filtered_out_candidates: 3,
    best_option_id: null,
    best_option_estimated_total: null,
    best_option_score: null,
    best_option_fit: null,
  },
  recovery_status: "RECOVERY_AVAILABLE" as const,
  suggestions: [
    {
      suggestion_id: "REC-maximum_flight_stops-1",
      changed_constraint: "maximum_flight_stops",
      original_value: "0",
      proposed_value: "1",
      relaxation_type: "INCREASE_MAX" as const,
      affected_scope: "Leg 2",
      diagnostic: {
        scope: "FLIGHT_LEG" as const,
        constraint_type: "maximum_flight_stops",
        metric: "stops",
        violation_direction: "ABOVE_MAX" as const,
        required_value: 0,
        observed_value: 1,
        leg_sequence: 2,
        stay_sequence: null,
        destination: "Goa",
        affected_leg_sequences: [],
        affected_stay_sequences: [],
      },
      eligible_option_count: 2,
      candidate_recovery_ratio: 0.66,
      best_option_id: "TRIP-1",
      estimated_total: 42000,
      score: 82,
      fit: "BALANCED" as const,
      proposed_preferences: {
        priority: "LOWEST_COST" as const,
        hard_constraints: {
          maximum_budget_inr: 100,
          maximum_flight_stops: 1,
          maximum_hotel_nightly_price: null,
          minimum_hotel_rating: null,
          maximum_flight_duration_minutes: null,
          maximum_rooms: null,
        },
        soft_preferences: [],
        avoid_preferences: [],
      },
      what_changed: "Maximum stops changed from 0 to 1.",
      why_it_helps: "2 options become eligible.",
      tradeoffs: ["Original requirement unchanged until explicit apply."],
      warning: "RELAXATION - NOT YOUR ORIGINAL REQUIREMENTS",
      deterministic_rank: 1,
    },
  ],
  metadata: {
    evaluated_suggestion_count: 2,
    returned_suggestion_count: 1,
    recovery_limit: 3,
    ordering_strategy: ["smallest_relaxation_asc"],
  },
  source: "DEMO" as const,
  warnings: [],
};

describe("ConstraintRecoveryPanel", () => {
  it("renders suggestions and apply/reset actions", async () => {
    const onApply = vi.fn();
    const onReset = vi.fn();

    render(
      <ConstraintRecoveryPanel
        recovery={recoveryPayload}
        onApplySuggestion={onApply}
        onResetToOriginal={onReset}
      />
    );

    expect(screen.getByText(/no options satisfy all of your must-have/i)).toBeVisible();
    expect(screen.getByText(/relaxation - not your original requirements/i)).toBeVisible();
    expect(screen.getByText(/affected scope: leg 2/i)).toBeVisible();
    expect(screen.getByText(/current: 1 stop\(s\)/i)).toBeVisible();
    expect(screen.getByText(/your limit: 0 stop\(s\)/i)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: /apply to planning/i }));
    expect(onApply).toHaveBeenCalledWith("REC-maximum_flight_stops-1");

    await userEvent.click(screen.getByRole("button", { name: /reset to original requirements/i }));
    expect(onReset).toHaveBeenCalled();
  });

  it("shows safe broad scope when diagnostic precision is unsupported", () => {
    const onApply = vi.fn();
    const onReset = vi.fn();

    const unknownScopePayload = {
      ...recoveryPayload,
      suggestions: [
        {
          ...recoveryPayload.suggestions[0],
          affected_scope: "Journey-wide",
          diagnostic: {
            ...recoveryPayload.suggestions[0].diagnostic,
            scope: "UNKNOWN" as const,
            observed_value: null,
            leg_sequence: null,
            stay_sequence: null,
            destination: null,
            affected_leg_sequences: [],
            affected_stay_sequences: [],
          },
        },
      ],
    };

    render(
      <ConstraintRecoveryPanel
        recovery={unknownScopePayload}
        onApplySuggestion={onApply}
        onResetToOriginal={onReset}
      />
    );

    expect(screen.getByText(/affected scope: journey-wide/i)).toBeVisible();
    expect(screen.queryByText(/^current:/i)).not.toBeInTheDocument();
    expect(screen.getByText(/your limit: 0 stop\(s\)/i)).toBeVisible();
  });
});

