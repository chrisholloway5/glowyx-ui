// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterColumns } from "./site-footer-columns";
import * as data from "./site-footer-columns-data";

afterEach(cleanup);

testSectionContract(SiteFooterColumns, {
  landmark: "contentinfo",
  looks: [{ variant: "muted" }, { glow: true }],
  optional: { description: null, places: [], legal: [] },
  data,
});

it("holds all links in one landmark, and says which one leads to another site", () => {
  render(<SiteFooterColumns />);
  const links = within(screen.getByRole("navigation", { name: "Footer" })).getAllByRole("link");
  expect(links).toHaveLength(data.groups.flatMap(({ links }) => links).length);
  const away = links.filter((link) => link.getAttribute("target") === "_blank");
  expect(away.map((link) => link.textContent)).toEqual([
    expect.stringMatching(/^Is it running\?.*new tab/),
  ]);
});

it("takes two links with one address", () => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  const links = ["Jobs", "Work with us"].map((label) => ({ label, href: "/jobs" }));
  render(<SiteFooterColumns groups={[{ heading: "Company", links }]} />);
  expect(screen.getByRole("link", { name: "Work with us" })).toBeTruthy();
  expect(said).not.toHaveBeenCalled();
  said.mockRestore();
});
