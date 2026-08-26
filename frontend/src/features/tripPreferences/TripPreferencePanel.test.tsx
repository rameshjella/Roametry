import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TripPreferencePanel } from "./TripPreferencePanel";
import { DEFAULT_PREFERENCES } from "./preferenceProfile";

describe("TripPreferencePanel", () => {
  it("renders Must/Prefer/Avoid sections and updates preferences", async () => {
    const onChange = vi.fn();
    render(<TripPreferencePanel profile={DEFAULT_PREFERENCES} onChange={onChange} />);

    expect(screen.getByText(/^must$/i)).toBeVisible();
    expect(screen.getByText(/^prefer$/i)).toBeVisible();
    expect(screen.getByText(/^avoid$/i)).toBeVisible();
    expect(screen.getByText(/hard requirement/i)).toBeVisible();

    await userEvent.type(screen.getByLabelText(/maximum budget/i), "50000");
    await userEvent.click(screen.getByLabelText(/fewer stops/i));
    await userEvent.click(screen.getByLabelText(/flight stops/i));

    expect(onChange).toHaveBeenCalled();
  });
});

