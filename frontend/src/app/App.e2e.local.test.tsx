import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { App } from "./App";

const backendUrl = process.env.ROAMETRY_E2E_BACKEND_URL;
const runLocalE2e = process.env.ROAMETRY_RUN_LOCAL_E2E === "true";

const maybeDescribe = backendUrl && runLocalE2e ? describe : describe.skip;

maybeDescribe("App local e2e discovery", () => {
  it("submits a real flight search to FastAPI and renders demo results", async () => {
    if (!backendUrl) {
      return;
    }

    vi.stubEnv("VITE_API_BASE_URL", backendUrl);

    render(<App />);

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^flight origin$/i), "BLR");
    await user.type(screen.getByLabelText(/^flight destination$/i), "DEL");
    await user.type(screen.getByLabelText(/^departure date$/i), "2026-12-10");
    await user.type(screen.getByLabelText(/^return date$/i), "2026-12-14");

    const travelers = screen.getByLabelText(/^traveler count$/i);
    await user.clear(travelers);
    await user.type(travelers, "2");

    await user.click(screen.getByRole("button", { name: /search flights/i }));

    expect(await screen.findByText(/demo flight data/i)).toBeVisible();
    expect(screen.getAllByText(/blr - del/i).length).toBeGreaterThan(0);
  });

  it("submits a real hotel search to FastAPI and renders demo results", async () => {
    if (!backendUrl) {
      return;
    }

    vi.stubEnv("VITE_API_BASE_URL", backendUrl);

    render(<App />);

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^hotel destination$/i), "Goa");
    await user.type(screen.getByLabelText(/^check-in date$/i), "2026-12-10");
    await user.type(screen.getByLabelText(/^check-out date$/i), "2026-12-13");

    const guests = screen.getByLabelText(/^guests$/i);
    await user.clear(guests);
    await user.type(guests, "2");

    const rooms = screen.getByLabelText(/^rooms$/i);
    await user.clear(rooms);
    await user.type(rooms, "1");

    await user.click(screen.getByRole("button", { name: /search stays/i }));

    expect(await screen.findByText(/demo hotel data/i)).toBeVisible();
    expect(screen.getByText(/azure coast retreat/i)).toBeVisible();
  });
});
