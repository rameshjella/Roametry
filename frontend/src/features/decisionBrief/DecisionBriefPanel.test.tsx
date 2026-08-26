import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DecisionBriefPanel } from "./DecisionBriefPanel";
import type { DecisionBrief } from "./decisionBrief";

function briefFixture(overrides?: Partial<DecisionBrief>): DecisionBrief {
  return {
    journey_kind: "SINGLE_TRIP",
    selected_option_id: "OPT-1",
    eligible: true,
    primary_signal: "BEST_PREFERENCE_MATCH",
    primary_label: "Best preference match",
    score: 84,
    score_label: "84/100",
    matched_preferences: ["Fewer stops", "Shorter flights"],
    unmet_preferences: ["Lower hotel cost"],
    penalized_preferences: ["Avoid overnight flights"],
    hard_constraint_summary: {
      satisfied: 1,
      violated: 0,
      violations: [],
    },
    reasons: [{ kind: "MUST", statement: "Meets active must-have constraints." }],
    tradeoffs: [],
    baseline: {
      status: "NO_BASELINE",
      source_label: null,
      summary: "Baseline comparison is not available yet.",
      details: [],
    },
    alternatives: [],
    warnings: [],
    personalization: {
      headline:
        "Based on what you told us, this is the strongest preference match among eligible options.",
      details: ["Matched preferences: Fewer stops, Shorter flights."],
    },
    ...overrides,
  };
}

describe("DecisionBriefPanel", () => {
  it("renders personalization narrative and avoid-penalty transparency", () => {
    render(<DecisionBriefPanel brief={briefFixture()} />);

    expect(screen.getAllByText(/based on what you told us/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/strongest preference match/i)).toBeVisible();
    expect(screen.getByText(/avoid preferences that reduced fit/i)).toBeVisible();
    expect(screen.getByText(/avoid overnight flights/i)).toBeVisible();
  });

  it("explains must-constraint exclusions when option is ineligible", () => {
    render(
      <DecisionBriefPanel
        brief={briefFixture({
          eligible: false,
          primary_signal: "INELIGIBLE",
          primary_label: "Ineligible under active must-have constraints",
          hard_constraint_summary: {
            satisfied: 0,
            violated: 1,
            violations: ["Maximum budget"],
          },
          personalization: {
            headline:
              "Based on what you told us, this option is currently excluded by your must-have constraints.",
            details: ["Most restrictive requirement(s): Maximum budget."],
          },
        })}
      />
    );

    expect(screen.getByText(/must constraints excluding this option/i)).toBeVisible();
    expect(screen.getAllByText(/maximum budget/i).length).toBeGreaterThan(0);
  });
});

