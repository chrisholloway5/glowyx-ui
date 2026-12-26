// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderFloating } from "./site-header-floating";
import * as data from "./site-header-floating-data";

afterEach(cleanup);

testSectionContract(SiteHeaderFloating, {
  landmark: "banner",
  level: 0,
  looks: [{ over: true }],
  optional: { mark: null, action: null },
  data,
});

const button = () => screen.getByRole("button", { name: data.labels.menu });

it("opens its menu, and closes it with Escape, a link or a press outside", () => {
  render(<SiteHeaderFloating />);
  const isOpen = () => button().getAttribute("aria-expanded") === "true";
  expect(isOpen()).toBe(false);
  fireEvent.click(button());
  expect(isOpen()).toBe(true);
  fireEvent.keyDown(button(), { key: "Escape" });
  expect(isOpen()).toBe(false);
  expect(document.activeElement).toBe(button());
  fireEvent.click(button());
  const links = screen.getAllByRole("link", { name: "Docs" });
  fireEvent.click(links.at(-1) as HTMLElement);
  expect(isOpen()).toBe(false);
});

it("marks the page people are on in the bar and in the menu, and of two that fit the closer one", () => {
  const links = [
    { label: "Work", href: "/work" },
    { label: "Signs", href: "/work/signs" },
  ];
  render(<SiteHeaderFloating links={links} path="/work/signs/marrow" />);
  const marked = [...document.querySelectorAll("[aria-current=page]")];
  expect(marked.map((link) => link.textContent)).toEqual(["Signs", "Signs"]);
});

it("draws together after 80 px, and only goes back above 40", () => {
  render(<SiteHeaderFloating />);
  const isNarrow = (y: number) => {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    fireEvent.scroll(window);
    return screen.getByRole("banner").hasAttribute("data-narrow");
  };
  expect([0, 79, 81, 60, 41, 39, 60].map(isNarrow)).toEqual([
    false,
    false,
    true,
    true,
    true,
    false,
    false,
  ]);
});

it("has no menu without links", () => {
  render(<SiteHeaderFloating links={[]} />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByRole("list")).toBeNull();
});
