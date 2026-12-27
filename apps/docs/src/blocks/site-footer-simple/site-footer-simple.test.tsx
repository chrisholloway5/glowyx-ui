// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterSimple } from "./site-footer-simple";
import * as data from "./site-footer-simple-data";

afterEach(cleanup);

testSectionContract(SiteFooterSimple, {
  landmark: "contentinfo",
  level: 0,
  looks: [{ look: "centered" }, { variant: "muted" }],
  optional: { brand: null, links: [], places: [] },
  data,
});

it("goes from the logo to the links and then to the icons, and marks the page people are on", () => {
  render(
    <SiteFooterSimple
      path="/privacy"
      links={[
        { label: "Terms", href: "/terms" },
        { label: "Privacy", href: "/privacy" },
      ]}
    />,
  );
  const links = screen.getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "/",
    "/terms",
    "/privacy",
    ...data.places.map(({ href }) => href),
  ]);
  const inNav = within(screen.getByRole("navigation", { name: "Footer" }));
  expect(inNav.getByRole("link", { current: "page" }).textContent).toBe("Privacy");
});
