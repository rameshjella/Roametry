import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TripPlanningForm } from "./TripPlanningForm";

describe("TripPlanningForm intent experience", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("shows a pre-plan intent summary and outcome-focused CTA", async () => {
    render(<TripPlanningForm />);

    expect(screen.getByRole("button", { name: /find my options/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /your trip/i })).toBeVisible();
    expect(screen.getByText(/hyd -> goi/i)).toBeVisible();
    expect(screen.getByText(/trip type: round trip/i)).toBeVisible();

    await userEvent.click(screen.getByLabelText(/fewer stops/i));
    expect(screen.getByText(/prefer: fewer stops/i)).toBeVisible();
  });

  it("keeps form inputs and explains preservation when planning fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));

    render(<TripPlanningForm />);
    const destination = screen.getByLabelText(/^trip destination$/i);
    await userEvent.clear(destination);
    await userEvent.type(destination, "DEL");

    await userEvent.type(screen.getByLabelText(/^trip departure date$/i), "2026-12-10");
    await userEvent.type(screen.getByLabelText(/^trip return date$/i), "2026-12-13");
    await userEvent.click(screen.getByRole("button", { name: /find my options/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/trip planning is unavailable/i);
    expect(screen.getByText(/inputs are still available on this form/i)).toBeVisible();
    expect(screen.getByLabelText(/^trip destination$/i)).toHaveValue("DEL");
  });
});

