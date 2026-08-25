import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { App } from "./App";

const backendUrl = process.env.ROAMETRY_E2E_BACKEND_URL;
const runLocalE2e = process.env.ROAMETRY_RUN_LOCAL_E2E === "true";

const maybeDescribe = backendUrl && runLocalE2e ? describe : describe.skip;

maybeDescribe("App local e2e preview", () => {
  it("submits a real request to FastAPI and renders response", async () => {
    if (!backendUrl) {
      return;
    }

    vi.stubEnv("VITE_API_BASE_URL", backendUrl);

    render(<App />);

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^destination$/i), "Jaipur");
    await user.type(screen.getByLabelText(/^start date$/i), "2026-12-10");
    await user.type(screen.getByLabelText(/^end date$/i), "2026-12-14");

    const travelers = screen.getByLabelText(/^travelers$/i);
    await user.clear(travelers);
    await user.type(travelers, "2");

    await user.type(screen.getByLabelText(/^budget \(inr\)$/i), "20000");
    await user.click(screen.getByRole("button", { name: /preview my journey/i }));

    expect(await screen.findByText(/request ready for planning workflow/i)).toBeVisible();
    expect(screen.getByText(/destination: jaipur/i)).toBeVisible();
  });
});
