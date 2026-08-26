import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App";

const backendUrl = process.env.ROAMETRY_E2E_BACKEND_URL;
const runLocalE2e = process.env.ROAMETRY_RUN_LOCAL_E2E === "true";
const runRealDestinationE2e = process.env.ROAMETRY_RUN_REAL_DESTINATION_E2E === "true";

const maybeDescribe = backendUrl && runLocalE2e ? describe : describe.skip;
const maybeDescribeReal =
  backendUrl && runLocalE2e && runRealDestinationE2e ? describe : describe.skip;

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

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.stubEnv("VITE_API_BASE_URL", backendUrl);
  });

  it("E2E-A01 - application loads core planner surfaces", () => {
    render(<App />);

    const primaryNav = screen.getByRole("navigation", { name: /roametry primary navigation/i });
    expect(within(primaryNav).getByRole("link", { name: /^plan a trip$/i })).toBeVisible();
    expect(within(primaryNav).getByRole("link", { name: /^compare$/i })).toBeVisible();
    expect(within(primaryNav).getByRole("link", { name: /^workspace$/i })).toBeVisible();
    expect(screen.getAllByRole("link", { name: /^plan a trip$/i }).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: /plan the trip, compare the options, and make a decision you can trust/i })
    ).toBeVisible();

    expect(screen.getByRole("heading", { name: /multi-city journey planner/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /trip planning/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /decision workspace/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /flight discovery/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /hotel discovery/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /planning preview/i })).toBeVisible();
  });

  it("E2E-A02 - backend health endpoint is reachable through local e2e path", async () => {
    const response = await fetch(`${backendUrl}/health`);
    expect(response.ok).toBe(true);
  });

  it("HOME-01 - quick start transitions into trip planning form", async () => {
    render(<App />);
    const user = userEvent.setup();
    const quickStart = screen.getByRole("form", { name: /start planning quickly/i });

    await user.clear(within(quickStart).getByLabelText(/^from$/i));
    await user.type(within(quickStart).getByLabelText(/^from$/i), "BLR");
    await user.clear(within(quickStart).getByLabelText(/^destination$/i));
    await user.type(within(quickStart).getByLabelText(/^destination$/i), "DEL");
    await user.clear(within(quickStart).getByLabelText(/^travelers$/i));
    await user.type(within(quickStart).getByLabelText(/^travelers$/i), "3");
    await user.click(within(quickStart).getByRole("button", { name: /^start planning$/i }));

    const trip = sectionByHeading(/trip planning/i);
    expect(within(trip).getByLabelText(/^trip origin$/i)).toHaveValue("BLR");
    expect(within(trip).getByLabelText(/^trip destination$/i)).toHaveValue("DEL");
    expect(within(trip).getByLabelText(/^trip travelers$/i)).toHaveValue(3);
  });

  it("E2E-A03 - planning preview succeeds", async () => {
    render(<App />);
    const user = userEvent.setup();
    const preview = sectionByHeading(/planning preview/i);

    await user.type(within(preview).getByLabelText(/^destination$/i), "Bengaluru");
    await user.type(within(preview).getByLabelText(/^start date$/i), "2026-12-10");
    await user.type(within(preview).getByLabelText(/^end date$/i), "2026-12-13");
    await user.clear(within(preview).getByLabelText(/^travelers$/i));
    await user.type(within(preview).getByLabelText(/^travelers$/i), "2");
    await user.type(within(preview).getByLabelText(/^budget/i), "45000");
    await user.click(within(preview).getByRole("button", { name: /preview my journey/i }));

    expect(
      await within(preview).findByText(/request ready for planning workflow/i)
    ).toBeVisible();
  });

  it("E2E-A04 - flight discovery returns deterministic demo options", async () => {
    render(<App />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^flight origin$/i), "BLR");
    await user.type(screen.getByLabelText(/^flight destination$/i), "DEL");
    await user.type(screen.getByLabelText(/^departure date$/i), "2026-12-10");
    await user.type(screen.getByLabelText(/^return date$/i), "2026-12-14");
    await user.clear(screen.getByLabelText(/^traveler count$/i));
    await user.type(screen.getByLabelText(/^traveler count$/i), "2");
    await user.click(screen.getByRole("button", { name: /search flights/i }));

    expect(await screen.findByText(/demo flight data/i)).toBeVisible();
    expect(screen.getAllByText(/blr\s*->\s*del/i).length).toBeGreaterThan(0);
  });

  it("E2E-A05 - hotel discovery returns deterministic demo options", async () => {
    render(<App />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^hotel destination$/i), "Goa");
    await user.type(screen.getByLabelText(/^check-in date$/i), "2026-12-10");
    await user.type(screen.getByLabelText(/^check-out date$/i), "2026-12-13");
    await user.clear(screen.getByLabelText(/^guests$/i));
    await user.type(screen.getByLabelText(/^guests$/i), "2");
    await user.clear(screen.getByLabelText(/^rooms$/i));
    await user.type(screen.getByLabelText(/^rooms$/i), "1");
    await user.click(screen.getByRole("button", { name: /search stays/i }));

    expect(await screen.findByText(/demo hotel data/i)).toBeVisible();
    expect(screen.getByText(/azure coast retreat/i)).toBeVisible();
  });

  it("E2E-B01 - single-trip planning composes flight and hotel results", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));

    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();
    expect(
      within(trip).getAllByText(/estimated trip total includes flight total/i).length
    ).toBeGreaterThan(0);
  });

  it("E2E-B02 - compare and scenario what-if are visible and resettable", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();

    await user.click(
      within(trip).getAllByRole("button", { name: /select for compare/i })[0]
    );
    await user.click(
      within(trip).getByRole("button", { name: /^compare$/i })
    );
    expect(
      await within(trip).findByRole("heading", { name: /deep comparison/i })
    ).toBeVisible();

    await user.type(within(trip).getByLabelText(/^scenario travelers$/i), "3");
    await user.type(within(trip).getByLabelText(/^scenario rooms$/i), "2");
    await user.click(within(trip).getByRole("button", { name: /apply scenario/i }));
    expect(await within(trip).findByText(/what changed/i)).toBeVisible();

    await user.click(within(trip).getByRole("button", { name: /reset scenario/i }));
    expect(within(trip).queryByText(/what changed/i)).not.toBeInTheDocument();
  }, 12_000);

  it("E2E-C01 - save and restore single-trip decision through unified workspace", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();

    await user.click(within(trip).getByRole("button", { name: /^save scenario$/i }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^save scenario$/i }));
    expect(
      await within(trip).findByText(/saved to your decision workspace/i)
    ).toBeVisible();

    const workspace = sectionByHeading(/decision workspace/i);
    await user.type(within(workspace).getByLabelText(/search decisions/i), "goi");
    expect(within(workspace).getByText(/matching:/i)).toBeVisible();
    await user.selectOptions(within(workspace).getByLabelText(/group by/i), "DESTINATION");
    expect(within(workspace).getByRole("heading", { name: /^goi$/i })).toBeVisible();

    const savedTripHeading = await within(workspace).findByRole("heading", {
      name: /goi - balanced/i,
    });
    const savedTripCard = savedTripHeading.closest("article");
    if (!savedTripCard) {
      throw new Error("Saved trip card not found for restore action.");
    }
    await user.click(within(savedTripCard).getByRole("button", { name: /^continue$/i }));
    expect(
      await within(trip).findByText(/restored single trip decision and recalculated options/i)
    ).toBeVisible();
  });

  it("E2E-C02 - mixed journey-type compare protection", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();
    await saveCurrentScenario(user, trip);

    await fillTripPlannerBasics(user, trip, { destination: "DEL" });
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();
    await saveCurrentScenario(user, trip);

    const multi = sectionByHeading(/multi-city journey planner/i);
    await fillMultiCityDates(user, multi);
    await user.click(within(multi).getByRole("button", { name: /^find my options$/i }));
    expect(await within(multi).findByText(/demo travel data/i)).toBeVisible();
    await saveCurrentScenario(user, multi);

    const workspace = sectionByHeading(/decision workspace/i);

    const singleCard = (
      await screen.findByRole("heading", {
        name: /goi - balanced/i,
      })
    ).closest("article");
    const secondSingleCard = (
      await screen.findByRole("heading", {
        name: /del - balanced/i,
      })
    ).closest("article");
    const multiCard = (
      await screen.findByRole("heading", {
        name: /hyd to goi - multi-city/i,
      })
    ).closest("article");

    if (!singleCard || !secondSingleCard || !multiCard) {
      throw new Error("Expected saved scenario cards for compare protection flow.");
    }

    await user.click(within(singleCard).getByRole("button", { name: /compare/i }));
    await user.click(within(multiCard).getByRole("button", { name: /compare/i }));

    expect(
      await within(workspace).findByRole("heading", {
        name: /comparison is unavailable for mixed journey types/i,
      })
    ).toBeVisible();
    expect(
      within(workspace).getByText(/remove one selection so only one journey type remains/i)
    ).toBeVisible();

    await user.click(within(multiCard).getByRole("button", { name: /in compare/i }));
    await user.click(within(secondSingleCard).getByRole("button", { name: /compare/i }));

    expect(
      await within(workspace).findByRole("heading", { name: /compare saved scenarios/i })
    ).toBeVisible();
    expect(
      within(workspace).queryByRole("heading", {
        name: /comparison is unavailable for mixed journey types/i,
      })
    ).not.toBeInTheDocument();
  }, 25_000);

  it("E2E-C03 - chosen single-trip option can be built into an itinerary", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();

    await user.click(within(trip).getAllByRole("button", { name: /select for compare/i })[0]);
    await saveCurrentScenario(user, trip);

    await user.click(within(trip).getByRole("button", { name: /^build trip$/i }));

    expect(await within(trip).findByText(/trip itinerary created/i)).toBeVisible();
    expect(within(trip).getByRole("heading", { name: /chronological itinerary/i })).toBeVisible();
    expect(within(trip).getByText(/status: chosen/i)).toBeVisible();
  }, 20_000);

  it("E2E-H01 - destination discovery initial state is visible and actionable", async () => {
    render(<App />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("link", { name: /^explore$/i }));

    const discovery = sectionByHeading(/destination discovery/i);
    expect(within(discovery).getByLabelText(/where do you want to go/i)).toBeVisible();
    expect(within(discovery).getByRole("button", { name: /search destinations/i })).toBeVisible();
  });

  it("E2E-D01 - multi-city planning renders route and totals", async () => {
    render(<App />);
    const user = userEvent.setup();
    const multi = sectionByHeading(/multi-city journey planner/i);

    await fillMultiCityDates(user, multi);
    await user.click(within(multi).getByRole("button", { name: /^find my options$/i }));

    expect(await within(multi).findByText(/demo travel data/i)).toBeVisible();
    expect(within(multi).getAllByText(/hyd -> del -> goi/i).length).toBeGreaterThan(0);
  });

  it("E2E-D02 - multi-city save and restore recalculates deterministically", async () => {
    render(<App />);
    const user = userEvent.setup();
    const multi = sectionByHeading(/multi-city journey planner/i);

    await fillMultiCityDates(user, multi);
    await user.click(within(multi).getByRole("button", { name: /^find my options$/i }));
    expect(await within(multi).findByText(/demo travel data/i)).toBeVisible();

    await user.click(within(multi).getByRole("button", { name: /^save scenario$/i }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^save scenario$/i }));
    expect(
      await within(multi).findByText(/saved to your decision workspace/i)
    ).toBeVisible();

    const cardHeading = await screen.findByRole("heading", {
      name: /hyd to goi - multi-city/i,
    });
    const card = cardHeading.closest("article");
    if (!card) {
      throw new Error("Saved multi-city card not found for restore action.");
    }
    await user.click(within(card).getByRole("button", { name: /^continue$/i }));
    expect(await within(multi).findByText(/restored and recalculated/i)).toBeVisible();
  });

  it("E2E-E01 - single-trip hard constraints trigger controlled recovery and explicit apply", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.type(
      within(trip).getByRole("spinbutton", { name: /maximum hotel nightly price/i }),
      "5500"
    );
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));

    expect(
      await within(trip).findByText(/no options satisfy all of your must-have requirements/i)
    ).toBeVisible();
    expect(within(trip).getByText(/relaxation - not your original requirements/i)).toBeVisible();

    await user.click(within(trip).getAllByRole("button", { name: /apply to planning/i })[0]);
    expect(await within(trip).findByText(/applied relaxation to planning/i)).toBeVisible();
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();
  });

  it("E2E-E02 - multi-city recovery diagnostics show scope and support reset", async () => {
    render(<App />);
    const user = userEvent.setup();
    const multi = sectionByHeading(/multi-city journey planner/i);

    await fillMultiCityDates(user, multi);
    await user.type(within(multi).getByLabelText(/maximum flight duration/i), "150");
    await user.click(within(multi).getByRole("button", { name: /^find my options$/i }));

    expect(
      await within(multi).findByText(/no options satisfy all of your must-have requirements/i)
    ).toBeVisible();
    expect(await within(multi).findByText(/affected scope: leg 2/i)).toBeVisible();
    expect(await within(multi).findByText(/current: .*minutes/i)).toBeVisible();
    expect(await within(multi).findByText(/your limit: 150 minutes/i)).toBeVisible();

    await user.click(
      within(multi).getByRole("button", { name: /reset to original requirements/i })
    );
    expect(
      await within(multi).findByText(/reset to original requirements\. recalculating options/i)
    ).toBeVisible();
  });

  it("E2E-E03 - deterministic multi-city planning ordering remains stable across repeated requests", async () => {
    render(<App />);
    const user = userEvent.setup();
    const multi = sectionByHeading(/multi-city journey planner/i);

    await fillMultiCityDates(user, multi);
    await user.click(within(multi).getByRole("button", { name: /^find my options$/i }));
    const firstRoute = await within(multi).findAllByText(/hyd -> del -> goi/i);

    await user.click(within(multi).getByRole("button", { name: /^find my options$/i }));
    const secondRoute = await within(multi).findAllByText(/hyd -> del -> goi/i);

    expect(firstRoute.length).toBeGreaterThan(0);
    expect(secondRoute.length).toBeGreaterThan(0);
    expect(within(multi).getByText(/demo travel data/i)).toBeVisible();
  });

  it("E2E-F01 - deterministic decision brief appears for eligible single-trip result", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));

    expect(await within(trip).findByRole("heading", { name: /trip decision brief/i })).toBeVisible();
    expect(within(trip).getByText(/eligible under active must-have constraints/i)).toBeVisible();
  });

  it("E2E-F02 - decision brief explains fit and trade-offs deterministically", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));

    expect((await within(trip).findAllByText(/^why$/i)).length).toBeGreaterThan(0);
    expect(within(trip).getAllByText(/trade-off/i).length).toBeGreaterThan(0);
  });

  it("E2E-F03 - decision brief respects hard constraints and marks ineligible outcomes", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.type(
      within(trip).getByRole("spinbutton", { name: /maximum hotel nightly price/i }),
      "5500"
    );
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));

    expect(
      (await within(trip).findAllByText(/ineligible under active must-have constraints/i)).length
    ).toBeGreaterThan(0);
  });

  it("E2E-F04 - planner decision brief recognizes a real saved-scenario baseline", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();

    await user.click(within(trip).getAllByRole("button", { name: /select for compare/i })[0]);
    await saveCurrentScenario(user, trip);

    await user.click(within(trip).getAllByRole("button", { name: /select for compare/i })[1]);

    expect(await within(trip).findByText(/source: saved scenario baseline/i)).toBeVisible();
    expect(within(trip).getByText(/compared with your baseline/i)).toBeVisible();
  });

  it("E2E-F06 - save and restore keeps baseline continuity after recalculation", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();

    await user.click(within(trip).getAllByRole("button", { name: /select for compare/i })[0]);
    await saveCurrentScenario(user, trip);

    await user.clear(within(trip).getByLabelText(/^trip destination$/i));
    await user.type(within(trip).getByLabelText(/^trip destination$/i), "DEL");

    const workspace = sectionByHeading(/decision workspace/i);
    const savedTripHeading = await within(workspace).findByRole("heading", {
      name: /goi - balanced/i,
    });
    const savedTripCard = savedTripHeading.closest("article");
    if (!savedTripCard) {
      throw new Error("Saved trip card not found for baseline restore continuity.");
    }

    await user.click(within(savedTripCard).getByRole("button", { name: /^continue$/i }));
    expect(
      await within(trip).findByText(/restored single trip decision and recalculated options/i)
    ).toBeVisible();
    expect(await within(trip).findByText(/source: saved scenario baseline/i)).toBeVisible();
  }, 12_000);

  it("E2E-F05 - decision brief shows no-baseline state when baseline is unavailable", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));

    expect(
      await within(trip).findByText(/baseline comparison is not available yet/i)
    ).toBeVisible();
    expect(
      within(trip).getByText(/save a scenario and set it as your baseline to compare future options/i)
    ).toBeVisible();
  });

  it("E2E-F08 - baseline trade-off messaging is visible and deterministic", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();

    await user.click(within(trip).getAllByRole("button", { name: /select for compare/i })[0]);
    await saveCurrentScenario(user, trip);
    await user.click(within(trip).getAllByRole("button", { name: /select for compare/i })[1]);

    expect((await within(trip).findAllByText(/trade-off/i)).length).toBeGreaterThan(0);
    expect(
      within(trip).getAllByText(
        /higher estimated total cost than baseline|lower estimated total cost than baseline|faster than baseline|slower than baseline/i
      ).length
    ).toBeGreaterThan(0);
  });

  it("E2E-F07 - mixed journey-type decision comparison remains protected", async () => {
    render(<App />);
    const user = userEvent.setup();
    const trip = sectionByHeading(/trip planning/i);

    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/demo travel data/i)).toBeVisible();
    await saveCurrentScenario(user, trip);

    const multi = sectionByHeading(/multi-city journey planner/i);
    await fillMultiCityDates(user, multi);
    await user.click(within(multi).getByRole("button", { name: /^find my options$/i }));
    expect(await within(multi).findByText(/demo travel data/i)).toBeVisible();
    await saveCurrentScenario(user, multi);

    const workspace = sectionByHeading(/decision workspace/i);
    const singleCard = (
      await screen.findByRole("heading", {
        name: /goi - balanced/i,
      })
    ).closest("article");
    const multiCard = (
      await screen.findByRole("heading", {
        name: /hyd to goi - multi-city/i,
      })
    ).closest("article");

    if (!singleCard || !multiCard) {
      throw new Error("Expected saved scenario cards for mixed-type protection.");
    }

    await user.click(within(singleCard).getByRole("button", { name: /compare/i }));
    await user.click(within(multiCard).getByRole("button", { name: /compare/i }));

    expect(
      await within(workspace).findByRole("heading", {
        name: /comparison is unavailable for mixed journey types/i,
      })
    ).toBeVisible();
  }, 10_000);

  it("E2E-G01 - integrated journey flows from home to timeline and trip brief", async () => {
    render(<App />);
    const user = userEvent.setup();

    expect(
      screen.getByRole("heading", {
        name: /plan your trip with clear trade-offs from the first click/i,
      })
    ).toBeVisible();

    const trip = sectionByHeading(/trip planning/i);
    await fillTripPlannerBasics(user, trip);
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));

    expect(await within(trip).findByRole("heading", { name: /trip decision brief/i })).toBeVisible();
    expect(await within(trip).findByText(/what roametry recommends/i)).toBeVisible();

    const compareButtons = await within(trip).findAllByRole("button", { name: /select for compare/i });
    await user.click(compareButtons[0]);
    await saveCurrentScenario(user, trip);

    const compareButtonsAfterSave = await within(trip).findAllByRole("button", { name: /select for compare/i });
    if (compareButtonsAfterSave.length > 1) {
      await user.click(compareButtonsAfterSave[1]);
      expect(await within(trip).findByText(/source: saved scenario baseline/i)).toBeVisible();
    }

    await user.click(within(trip).getAllByRole("button", { name: /^choose$/i })[0]);
    await user.click(within(trip).getByRole("button", { name: /^build trip$/i }));

    expect(await within(trip).findByText(/trip itinerary created/i)).toBeVisible();
    expect(within(trip).getByRole("heading", { name: /trip brief/i })).toBeVisible();
    expect(within(trip).getByRole("heading", { name: /chronological itinerary/i })).toBeVisible();

    const workspace = sectionByHeading(/decision workspace/i);
    const savedTripHeading = await within(workspace).findByRole("heading", {
      name: /goi - balanced/i,
    });
    const savedTripCard = savedTripHeading.closest("article");
    if (!savedTripCard) {
      throw new Error("Saved trip card not found for integrated journey continue action.");
    }
    await user.click(within(savedTripCard).getByRole("button", { name: /^continue$/i }));
    expect(await screen.findByText(/restoring single trip decision/i)).toBeVisible();
  }, 15_000);
});

maybeDescribeReal("App local e2e destination discovery with live provider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.stubEnv("VITE_API_BASE_URL", backendUrl);
  });

  it("E2E-H02/H03/H04 - real destination search shows source and plans selected destination", async () => {
    render(<App />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("link", { name: /^explore$/i }));
    const discovery = sectionByHeading(/destination discovery/i);

    await user.type(within(discovery).getByLabelText(/where do you want to go/i), "Goa");
    await user.click(within(discovery).getByRole("button", { name: /search destinations/i }));

    expect(await within(discovery).findByText(/source mode: live/i)).toBeVisible();
    const resultHeading = await within(discovery).findByRole("heading", { name: /goa/i });
    const resultCard = resultHeading.closest("article");
    if (!resultCard) {
      throw new Error("Expected destination result card in discovery flow.");
    }

    await user.click(within(resultCard).getByRole("button", { name: /explore destination/i }));
    expect(await within(discovery).findByRole("heading", { name: /selected destination/i })).toBeVisible();
    expect(within(discovery).getByText(/source:/i)).toBeVisible();

    await user.click(within(discovery).getByRole("button", { name: /plan this destination/i }));
    expect(await screen.findByLabelText(/^trip destination$/i)).toHaveValue("Goa");
  }, 25_000);

  it("E2E-I01/I02/I03/I05 - itinerary map syncs with day filters and selected stops", async () => {
    render(<App />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("link", { name: /^explore$/i }));
    const discovery = sectionByHeading(/destination discovery/i);

    await user.type(within(discovery).getByLabelText(/where do you want to go/i), "Goa");
    await user.click(within(discovery).getByRole("button", { name: /search destinations/i }));

    const resultHeading = await within(discovery).findByRole("heading", { name: /goa/i });
    const resultCard = resultHeading.closest("article");
    if (!resultCard) {
      throw new Error("Expected destination result card in map e2e flow.");
    }
    await user.click(within(resultCard).getByRole("button", { name: /explore destination/i }));
    await user.click(within(discovery).getByRole("button", { name: /plan this destination/i }));

    const trip = sectionByHeading(/trip planning/i);
    await fillTripPlannerBasics(user, trip, { destination: "Goa" });
    await user.click(within(trip).getByRole("button", { name: /find my options/i }));
    expect(await within(trip).findByText(/travel data/i)).toBeVisible();

    await user.click(within(trip).getAllByRole("button", { name: /select for compare/i })[0]);
    await saveCurrentScenario(user, trip);
    await user.click(within(trip).getByRole("button", { name: /^build trip$/i }));

    expect(await within(trip).findByRole("heading", { name: /trip map/i })).toBeVisible();
    expect(within(trip).getByRole("tab", { name: /^all$/i })).toBeVisible();
    await user.click(within(trip).getByRole("tab", { name: /day 1/i }));
    await user.click(within(trip).getByRole("button", { name: /day 1:/i }));
    expect(await within(trip).findByRole("heading", { name: /goa/i })).toBeVisible();
    expect(within(trip).getByText(/day 1 planned stop/i)).toBeVisible();
  }, 45_000);
});

function sectionByHeading(name: RegExp): HTMLElement {
  const heading = screen.getByRole("heading", { name });
  const section = heading.closest("section");
  if (!section) {
    throw new Error(`Section not found for heading pattern: ${name.toString()}`);
  }
  return section;
}

async function fillTripPlannerBasics(
  user: ReturnType<typeof userEvent.setup>,
  section: HTMLElement,
  overrides?: {
    origin?: string;
    destination?: string;
    departureDate?: string;
    returnDate?: string;
    travelers?: string;
    rooms?: string;
  }
): Promise<void> {
  const scoped = within(section);
  await user.clear(scoped.getByLabelText(/^trip origin$/i));
  await user.type(scoped.getByLabelText(/^trip origin$/i), overrides?.origin ?? "HYD");
  await user.clear(scoped.getByLabelText(/^trip destination$/i));
  await user.type(scoped.getByLabelText(/^trip destination$/i), overrides?.destination ?? "GOI");
  await user.clear(scoped.getByLabelText(/^trip departure date$/i));
  await user.type(
    scoped.getByLabelText(/^trip departure date$/i),
    overrides?.departureDate ?? "2026-12-10"
  );
  await user.clear(scoped.getByLabelText(/^trip return date$/i));
  await user.type(
    scoped.getByLabelText(/^trip return date$/i),
    overrides?.returnDate ?? "2026-12-13"
  );
  await user.clear(scoped.getByLabelText(/^trip travelers$/i));
  await user.type(scoped.getByLabelText(/^trip travelers$/i), overrides?.travelers ?? "2");
  await user.clear(scoped.getByLabelText(/^trip rooms$/i));
  await user.type(scoped.getByLabelText(/^trip rooms$/i), overrides?.rooms ?? "1");
}

async function saveCurrentScenario(
  user: ReturnType<typeof userEvent.setup>,
  section: HTMLElement
): Promise<void> {
  await user.click(within(section).getByRole("button", { name: /^save scenario$/i }));
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: /^save scenario$/i }));
  expect(await within(section).findByText(/saved to your decision workspace/i)).toBeVisible();
}

async function fillMultiCityDates(
  user: ReturnType<typeof userEvent.setup>,
  section: HTMLElement
): Promise<void> {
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
}

async function isBackendReachable(baseUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${baseUrl}/health`);
    return response.ok;
  } catch {
    return false;
  }
}
