import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App";

describe("App planning preview", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders initial page and form fields", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", {
        name: /plan around your journey, not just your destination/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^destination$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^start date$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^end date$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^travelers$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^budget \(inr\)$/i)).toBeInTheDocument();
  });

  it("submits valid input and renders success response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          slice: "BUILD-03_FOUNDATION",
          accepted: true,
          planning_status: "INTENT_VALIDATED_FOUNDATION_READY",
          normalized_intent: {
            destination: "Pune",
            start_date: "2026-10-01",
            end_date: "2026-10-05",
            travelers: 2,
            budget: 45000,
            currency: "INR",
          },
          validation_messages: [],
          notes: ["Travel providers will be connected in a later build."],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<App />);
    await fillAndSubmitValidForm();

    expect(await screen.findByText(/request ready for planning workflow/i)).toBeVisible();
    expect(screen.getByText(/destination: pune/i)).toBeVisible();
  });

  it("shows loading state while request is in progress", async () => {
    let resolveFetch: ((value: Response) => void) | null = null;
    const pendingFetch = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    vi.spyOn(globalThis, "fetch").mockReturnValue(pendingFetch);

    render(<App />);
    await fillAndSubmitValidForm();

    expect(screen.getByRole("status")).toHaveTextContent(/validating your planning intent/i);

    resolveFetch?.(
      new Response(
        JSON.stringify({
          slice: "BUILD-03_FOUNDATION",
          accepted: true,
          planning_status: "INTENT_VALIDATED_FOUNDATION_READY",
          normalized_intent: {
            destination: "Pune",
            start_date: "2026-10-01",
            end_date: "2026-10-05",
            travelers: 2,
            budget: 45000,
            currency: "INR",
          },
          validation_messages: [],
          notes: ["Travel providers will be connected in a later build."],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    await waitFor(() => {
      expect(screen.getByText(/request ready for planning workflow/i)).toBeVisible();
    });
  });

  it("renders validation error response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            type: "VALIDATION_ERROR",
            message: "Planning preview validation failed.",
            details: [
              {
                code: "DATE_RANGE_INVALID",
                field: "end_date",
                message: "End date cannot be before start date.",
                severity: "error",
              },
            ],
          },
        }),
        { status: 422, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<App />);
    await fillAndSubmitValidForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(/we need a few corrections/i);
    expect(
      screen.getAllByText(/end date cannot be before start date/i).length
    ).toBeGreaterThan(0);
  });

  it("renders API failure state", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));

    render(<App />);
    await fillAndSubmitValidForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /roametry service is unavailable/i
    );
    expect(screen.getByText(/unable to connect to roametry service/i)).toBeVisible();
  });
});

async function fillAndSubmitValidForm() {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText(/^destination$/i), "Pune");
  await user.type(screen.getByLabelText(/^start date$/i), "2026-10-01");
  await user.type(screen.getByLabelText(/^end date$/i), "2026-10-05");

  const travelers = screen.getByLabelText(/^travelers$/i);
  await user.clear(travelers);
  await user.type(travelers, "2");

  await user.type(screen.getByLabelText(/^budget \(inr\)$/i), "45000");
  await user.click(screen.getByRole("button", { name: /preview my journey/i }));
}
