// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { MouseEvent } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderFocus } from "./site-header-focus";
import * as data from "./site-header-focus-data";

afterEach(cleanup);

testSectionContract(SiteHeaderFocus, {
  landmark: "banner",
  level: 0,
  looks: [{ current: 3 }, { steps: [], title: "Your application" }],
  optional: { brand: null, help: null, leave: null },
  data,
  later: [data.labels.done, data.labels.finished],
});

const steps = () => within(screen.getByRole("list", { name: "Progress" })).getAllByRole("listitem");

it("has links to the steps that are done, and none to those that come", () => {
  render(<SiteHeaderFocus current={3} />);
  const links = steps().map((step) => within(step).queryByRole("link")?.getAttribute("href"));
  expect(links).toEqual(["#dates", "#guests", undefined, undefined]);
  expect(steps().map((step) => step.getAttribute("aria-current"))).toEqual([
    null,
    null,
    "step",
    null,
  ]);
  expect(steps()[0]?.textContent).toContain("Dates, done");
  expect(screen.queryAllByRole("button")).toHaveLength(0);
});

it("says the step in words where the list has no room", () => {
  render(<SiteHeaderFocus current={2} />);
  expect(screen.getByText("Step 2 of 4").parentElement?.textContent).toBe("Step 2 of 4 Guests");
});

it("asks at the logo as at the way out", () => {
  const ask = vi.fn((event: MouseEvent) => event.preventDefault());
  render(<SiteHeaderFocus onLeave={ask} />);
  const pressed = (name: string) => fireEvent.click(screen.getByRole("link", { name }));
  // `false` says that the way was held.
  expect(pressed("Harthollow, Home")).toBe(false);
  expect(pressed("Save and leave")).toBe(false);
  expect(ask).toHaveBeenCalledTimes(2);
});

it("ends with all steps done", () => {
  render(<SiteHeaderFocus current={5} leave={null} />);
  expect(screen.getByText("All done")).toBeDefined();
  expect(steps().every((step) => step.textContent?.endsWith(", done"))).toBe(true);
  expect(screen.queryByText(/^Step/)).toBeNull();
});

it("takes a number that is out of its range", () => {
  for (const current of [0, -3, Number.NaN]) {
    const { unmount } = render(<SiteHeaderFocus current={current} />);
    expect(screen.getByText("Step 1 of 4")).toBeDefined();
    unmount();
  }
});

it("shows a telephone for a number alone, and not for a page or an email", () => {
  const help = { label: "Help", detail: "Get help" };
  const signs = ["tel:+12125550142", "/help", "mailto:help@example.com"].map((href) => {
    const { unmount } = render(<SiteHeaderFocus help={{ ...help, href }} />);
    const sign = screen.getByRole("link", { name: /Get help/ }).querySelector("svg");
    const isPhone = sign?.classList.contains("lucide-phone");
    unmount();
    return isPhone;
  });
  expect(signs).toEqual([true, false, false]);
});
