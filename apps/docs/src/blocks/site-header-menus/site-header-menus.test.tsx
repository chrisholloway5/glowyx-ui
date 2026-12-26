// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderMenus } from "./site-header-menus";
import * as data from "./site-header-menus-data";

afterEach(cleanup);

testSectionContract(SiteHeaderMenus, {
  landmark: "banner",
  level: 0,
  looks: [{ variant: "floating" }, { variant: "clear", tone: "light" }],
  optional: { signIn: null, start: null },
  data,
});

it("marks the page people are on, and the word whose panel holds it", () => {
  const page = { href: "/board", description: "Every job", icon: null };
  const entries = [
    { label: "Product", pages: [{ ...page, label: "Board" }] },
    { label: "Prices", href: "/prices" },
  ];
  const { rerender } = render(<SiteHeaderMenus entries={entries} path="/board/42" />);
  const current = () => document.querySelector("[aria-current=page]")?.textContent;
  expect(current()).toMatch(/^Board/);
  expect(screen.getByRole("button", { name: "Product" }).hasAttribute("data-active")).toBe(true);
  rerender(<SiteHeaderMenus entries={entries} path="/prices" />);
  expect(current()).toBe("Prices");
  expect(screen.getByRole("button", { name: "Product" }).hasAttribute("data-active")).toBe(false);
});
