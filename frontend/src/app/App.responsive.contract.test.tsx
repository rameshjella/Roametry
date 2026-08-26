import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App";

describe("App responsive shell contract", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("opens and closes primary navigation through the mobile menu control", async () => {
    render(<App />);
    const user = userEvent.setup();

    const menu = screen.getByRole("button", { name: /^menu$/i });
    const nav = screen.getByRole("navigation", { name: /roametry primary navigation/i });

    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(nav.className.includes("is-open")).toBe(false);

    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    expect(nav.className.includes("is-open")).toBe(true);

    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(nav.className.includes("is-open")).toBe(false);
  });

  it("collapses mobile navigation after choosing a destination section", async () => {
    render(<App />);
    const user = userEvent.setup();

    const menu = screen.getByRole("button", { name: /^menu$/i });
    const nav = screen.getByRole("navigation", { name: /roametry primary navigation/i });

    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");

    await user.click(within(nav).getByRole("link", { name: /^plan a trip$/i }));
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(nav.className.includes("is-open")).toBe(false);
  });
});

