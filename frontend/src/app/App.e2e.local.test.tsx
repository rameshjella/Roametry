import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { App } from "./App";

const backendUrl = process.env.ROAMETRY_E2E_BACKEND_URL;
const runLocalE2e = process.env.ROAMETRY_RUN_LOCAL_E2E === "true";

const maybeDescribe = backendUrl && runLocalE2e ? describe : describe.skip;

maybeDescribe("App local e2e discovery", () => {
  beforeAll(async () => {
    if (!backendUrl) {
      throw new Error(
        "ROAMETRY_E2E_BACKEND_URL must be set when ROAMETRY_RUN_LOCAL_E2E=true."
      );
    }
    const reachable = await isBackendReachable(backendUrl);
    if (!reachable) {
      throw new Error(
        `Local E2E backend is unreachable at ${backendUrl}/health. Start FastAPI first or use the project local E2E script.`
      );
    }
  });

  it("submits a real multi-city planning request and renders journey options", async () => {
    vi.stubEnv("VITE_API_BASE_URL", backendUrl);

    render(<App />);

    const user = userEvent.setup();
    const heading = screen.getByRole("heading", { name: /multi-city journey planner/i });
    const section = heading.closest("section");
    if (!section) {
      return;
    }
    const scoped = within(section);

    const departureDates = scoped.getAllByLabelText(/^leg departure date$/i);
    await user.type(departureDates[0], "2026-12-10");
    await user.type(departureDates[1], "2026-12-13");

    const checkIns = scoped.getAllByLabelText(/^check-in$/i);
    await user.type(checkIns[0], "2026-12-10");
    await user.type(checkIns[1], "2026-12-13");

    const checkOuts = scoped.getAllByLabelText(/^check-out$/i);
    await user.type(checkOuts[0], "2026-12-13");
    await user.type(checkOuts[1], "2026-12-16");

    await user.click(scoped.getByRole("button", { name: /^plan journey$/i }));

    expect(await scoped.findByText(/demo travel data/i)).toBeVisible();
    expect(scoped.getAllByText(/hyd -> del -> goi/i).length).toBeGreaterThan(0);

    await user.click(scoped.getByRole("button", { name: /^save scenario$/i }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^save scenario$/i }));
    expect(await scoped.findByText(/saved to your decision workspace/i)).toBeVisible();

    const cardHeading = await screen.findByRole("heading", { name: /hyd to goi - multi-city/i });
    const card = cardHeading.closest("article");
    if (!card) {
      return;
    }
    await user.click(within(card).getByRole("button", { name: /^restore$/i }));
    expect(await scoped.findByText(/restored and recalculated/i)).toBeVisible();
  });

  it("submits a real flight search to FastAPI and renders demo results", async () => {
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

  it("submits a real trip planning request and renders combined option", async () => {
    vi.stubEnv("VITE_API_BASE_URL", backendUrl);

    const view = render(<App />);

    const user = userEvent.setup();

    const origin = screen.getByLabelText(/^trip origin$/i);
    await user.clear(origin);
    await user.type(origin, "HYD");

    const destination = screen.getByLabelText(/^trip destination$/i);
    await user.clear(destination);
    await user.type(destination, "GOI");

    await user.type(screen.getByLabelText(/^trip departure date$/i), "2026-12-10");
    await user.type(screen.getByLabelText(/^trip return date$/i), "2026-12-13");

    const travelers = screen.getByLabelText(/^trip travelers$/i);
    await user.clear(travelers);
    await user.type(travelers, "2");

    const rooms = screen.getByLabelText(/^trip rooms$/i);
    await user.clear(rooms);
    await user.type(rooms, "1");

    await user.click(screen.getByRole("button", { name: /plan my trip/i }));

    expect(await screen.findByText(/demo travel data/i)).toBeVisible();
    expect(screen.getAllByText(/estimated trip total includes flight total/i).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /^save scenario$/i }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^save scenario$/i }));
    expect(await screen.findByRole("heading", { name: /goi - balanced/i })).toBeVisible();

    view.unmount();
    render(<App />);
    expect(await screen.findByRole("heading", { name: /goi - balanced/i })).toBeVisible();

    const searchInput = screen.getByLabelText(/search decisions/i);
    await user.type(searchInput, "goi");
    expect(screen.getByText(/matching:/i)).toBeVisible();
    await user.clear(searchInput);
    expect(screen.getByText(/matching:/i)).toBeVisible();

    await user.selectOptions(screen.getByLabelText(/group by/i), "DESTINATION");
    expect(screen.getByRole("heading", { name: /^goi$/i })).toBeVisible();

    await user.selectOptions(screen.getByLabelText(/sort by/i), "NAME_ASC");

    const savedTripHeading = await screen.findByRole("heading", { name: /goi - balanced/i });
    const savedTripCard = savedTripHeading.closest("article");
    if (!savedTripCard) {
      throw new Error("Saved trip card not found for restore action.");
    }
    await user.click(within(savedTripCard).getByRole("button", { name: /^restore$/i }));
    expect(await screen.findByText(/demo travel data/i)).toBeVisible();

    await user.click(screen.getAllByRole("button", { name: /select for compare/i })[0]);
    await user.click(screen.getByRole("button", { name: /compare selected options/i }));
    expect(await screen.findByRole("heading", { name: /deep comparison/i })).toBeVisible();

    await user.type(screen.getByLabelText(/^scenario travelers$/i), "3");
    await user.type(screen.getByLabelText(/^scenario rooms$/i), "2");
    await user.click(screen.getByRole("button", { name: /apply scenario/i }));

    expect(await screen.findByText(/what changed/i)).toBeVisible();

    await user.click(screen.getByRole("button", { name: /^save scenario$/i }));
    const secondDialog = screen.getByRole("dialog");
    await user.clear(within(secondDialog).getByLabelText(/^scenario name$/i));
    await user.type(within(secondDialog).getByLabelText(/^scenario name$/i), "Goa - Comfort");
    await user.click(within(secondDialog).getByRole("button", { name: /^save scenario$/i }));
  }, 20_000);

  it("shows single-trip recovery suggestions and applies a relaxation explicitly", async () => {
    vi.stubEnv("VITE_API_BASE_URL", backendUrl);
    render(<App />);
    const user = userEvent.setup();

    const tripHeading = screen.getByRole("heading", { name: /trip planning/i });
    const tripSection = tripHeading.closest("section");
    if (!tripSection) {
      throw new Error("Trip Planning section not found for local E2E recovery test.");
    }
    const scoped = within(tripSection);

    const origin = scoped.getByLabelText(/^trip origin$/i);
    await user.clear(origin);
    await user.type(origin, "HYD");
    const destination = scoped.getByLabelText(/^trip destination$/i);
    await user.clear(destination);
    await user.type(destination, "GOI");
    await user.type(scoped.getByLabelText(/^trip departure date$/i), "2026-12-10");
    await user.type(scoped.getByLabelText(/^trip return date$/i), "2026-12-13");

    await user.type(
      scoped.getByRole("spinbutton", { name: /maximum hotel nightly price/i }),
      "5500"
    );
    await user.click(scoped.getByRole("button", { name: /plan my trip/i }));

    expect(
      await scoped.findByText(/no options satisfy all of your must-have requirements/i)
    ).toBeVisible();

    const applyButtons = scoped.getAllByRole("button", { name: /apply to planning/i });
    await user.click(applyButtons[0]);
    expect(await scoped.findByText(/applied relaxation to planning/i)).toBeVisible();
    expect(await scoped.findByText(/demo travel data/i)).toBeVisible();
  });

  it("shows multi-city recovery suggestions and supports reset to original requirements", async () => {
    vi.stubEnv("VITE_API_BASE_URL", backendUrl);
    render(<App />);
    const user = userEvent.setup();

    const heading = screen.getByRole("heading", { name: /multi-city journey planner/i });
    const section = heading.closest("section");
    if (!section) {
      return;
    }
    const scoped = within(section);

    const departureDates = scoped.getAllByLabelText(/^leg departure date$/i);
    await user.type(departureDates[0], "2026-12-10");
    await user.type(departureDates[1], "2026-12-13");
    const checkIns = scoped.getAllByLabelText(/^check-in$/i);
    await user.type(checkIns[0], "2026-12-10");
    await user.type(checkIns[1], "2026-12-13");
    const checkOuts = scoped.getAllByLabelText(/^check-out$/i);
    await user.type(checkOuts[0], "2026-12-13");
    await user.type(checkOuts[1], "2026-12-16");

    await user.type(scoped.getByLabelText(/maximum flight duration/i), "150");
    await user.click(scoped.getByRole("button", { name: /^plan journey$/i }));

    expect(
      await scoped.findByText(/no options satisfy all of your must-have requirements/i)
    ).toBeVisible();
    expect(await scoped.findByText(/affected scope: leg 2/i)).toBeVisible();
    expect(await scoped.findByText(/current: .*minutes/i)).toBeVisible();
    expect(await scoped.findByText(/your limit: 150 minutes/i)).toBeVisible();

    await user.click(
      scoped.getByRole("button", { name: /reset to original requirements/i })
    );
    expect(await scoped.findByText(/reset to original requirements\. recalculating options/i)).toBeVisible();
  });
});

async function isBackendReachable(baseUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${baseUrl}/health`);
    return response.ok;
  } catch {
    return false;
  }
}
