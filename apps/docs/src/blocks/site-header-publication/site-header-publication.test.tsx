// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderPublication } from "./site-header-publication";
import * as data from "./site-header-publication-data";

afterEach(cleanup);

const article = { id: "planks", title: "Two new planks" };

testSectionContract(SiteHeaderPublication, {
  landmark: "banner",
  level: 0,
  looks: [
    { article },
    { slim: true },
    { breaking: { label: "Just in", text: "The harbour road is closed", href: "#road" } },
    { name: "The Lower Varrow Valley Gazette" },
  ],
  optional: { motto: null, date: null, ears: null, search: null, signIn: null, subscribe: null },
  data,
});

it("has the name as the h1 of the first page, and nowhere else", () => {
  const { rerender } = render(<SiteHeaderPublication isFront />);
  const title = screen.getByRole("heading", { level: 1, name: "Varrowby, Front page" });
  expect(within(title).getByRole("link").getAttribute("aria-current")).toBe("page");
  rerender(<SiteHeaderPublication />);
  expect(screen.queryByRole("heading")).toBeNull();
  rerender(<SiteHeaderPublication article={article} isFront />);
  expect(screen.queryByRole("heading")).toBeNull();
});

it("writes the paper's own day, whatever the reader's clock says", () => {
  render(<SiteHeaderPublication date="2027-01-01" />);
  // Some machines write a comma after the weekday.
  expect(screen.getByText(/^Friday,? 1 January 2027$/).getAttribute("datetime")).toBe("2027-01-01");
});

it("marks the section that a page belongs to", () => {
  const sections = ["Boats", "Garden"].map((label) => ({
    label,
    href: `/topics/${label.toLowerCase()}`,
  }));
  render(<SiteHeaderPublication sections={sections} path="/topics/garden/page-2" />);
  const current = [...document.querySelectorAll("[aria-current=page]")];
  expect(new Set(current.map((link) => link.textContent))).toEqual(new Set(["Garden"]));
});

it("takes lettering of your own, and still says the name", () => {
  render(<SiteHeaderPublication lettering={<svg aria-hidden="true" />} />);
  const [first] = screen.getAllByRole("link", { name: "Varrowby, Front page" });
  expect(first?.querySelector("svg")).toBeTruthy();
});

it("is slim from the start on a page that is neither the front nor an article", () => {
  render(<SiteHeaderPublication slim path="#garden" />);
  // Once, and not a second time in a bar that waits.
  expect(screen.getAllByRole("link", { name: "Garden" })).toHaveLength(1);
  expect(screen.getAllByRole("link", { name: "Varrowby, Front page" })).toHaveLength(1);
  expect(screen.queryByText(data.motto)).toBeNull();
  expect(screen.queryByRole("progressbar")).toBeNull();
});
