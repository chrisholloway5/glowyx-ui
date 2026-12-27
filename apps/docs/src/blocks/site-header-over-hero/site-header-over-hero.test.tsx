// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderOverHero, type SiteHeaderOverHeroProps } from "./site-header-over-hero";
import * as data from "./site-header-over-hero-data";

afterEach(cleanup);

testSectionContract(SiteHeaderOverHero, {
  landmark: "banner",
  level: 0,
  looks: [{ tone: "dark" }, { over: null }],
  optional: { brand: null, action: null, links: [] },
  data,
});

/** The bar as a server writes it, before any script has looked at the page. */
function written(props: SiteHeaderOverHeroProps) {
  const page = document.createElement("div");
  page.innerHTML = renderToString(<SiteHeaderOverHero {...props} />);
  const bar = page.querySelector("header");
  if (!bar) throw new Error("No bar");
  return bar;
}

it("is written see-through for a page with a picture, and solid for one without", () => {
  const over = written({ over: "picture" });
  expect(over.hasAttribute("data-over")).toBe(true);
  expect(over.classList.contains("fixed")).toBe(true);
  expect(over.classList.contains("dark")).toBe(true);
  const plain = written({ over: null });
  expect(plain.hasAttribute("data-over")).toBe(false);
  expect(plain.classList.contains("sticky")).toBe(true);
  expect(plain.classList.contains("dark")).toBe(false);
});

it("has the page's colours as soon as its menu is open", () => {
  render(<SiteHeaderOverHero tone="dark" />);
  const bar = screen.getByRole("banner");
  expect(bar.classList.contains("light")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  expect(bar.classList.contains("light")).toBe(false);
  expect(bar.hasAttribute("data-over")).toBe(false);
});
