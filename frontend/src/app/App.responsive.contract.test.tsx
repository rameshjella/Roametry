import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App";

describe("App responsive shell contract", () => {
  const viewports = [
    { label: "mobile", width: 390, height: 844 },
    { label: "tablet", width: 834, height: 1112 },
    { label: "desktop", width: 1280, height: 900 },
  ] as const;

  const setViewport = (width: number, height: number) => {
    Object.defineProperty(window, "innerWidth", { value: width, writable: true, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: height, writable: true, configurable: true });
    window.dispatchEvent(new Event("resize"));
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    setViewport(1280, 900);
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

  it.each(viewports)(
    "keeps core journey actions visible at $label viewport",
    ({ width, height }) => {
      setViewport(width, height);
      render(<App />);

      expect(screen.getByRole("navigation", { name: /roametry primary navigation/i })).toBeVisible();
      expect(screen.getByRole("link", { name: /^explore$/i })).toBeVisible();
      expect(screen.getByRole("heading", { name: /plan your trip with clear trade-offs/i })).toBeVisible();
      expect(screen.getAllByRole("link", { name: /^plan a trip$/i }).length).toBeGreaterThan(0);
      expect(screen.getByRole("heading", { name: /decision workspace/i })).toBeVisible();
    }
  );
});

