// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterDirectory } from "./site-footer-directory";
import * as data from "./site-footer-directory-data";

afterEach(cleanup);

testSectionContract(SiteFooterDirectory, {
  landmark: "contentinfo",
  looks: [{ variant: "muted" }, { most: 3 }],
  optional: { siteMap: null, sisters: null, legal: [] },
  // The first eight of a group are shown.
  later: ["School uniforms on loan", "Governors"],
  data,
});

const total = data.groups.flatMap(({ links }) => links).length;
const type = (value: string) =>
  fireEvent.change(screen.getByRole("searchbox", { name: "Find a page" }), { target: { value } });
const found = () =>
  within(screen.getByRole("navigation", { name: "Footer" }))
    .getAllByRole("link")
    .map((link) => link.textContent);

it("shows eight links of a group and the page about all of it, and finds the others", () => {
  render(<SiteFooterDirectory />);
  const schools = screen.getByRole("list", { name: /^Schools/ });
  expect(within(schools).getAllByRole("link")).toHaveLength(9);
  expect(screen.queryByRole("link", { name: "Governors" })).toBeNull();
  type("govern");
  expect(found()).toEqual(["Governors"]);
  expect(screen.getByText(`1 of ${total} pages`)).toBeTruthy();
});

it("takes capitals, accents and a keyboard without ü for the same", () => {
  const links = ["Müll und Papier", "Grüne Tonne", "Straßen"].map((label) => ({
    label,
    href: label,
  }));
  render(<SiteFooterDirectory groups={[{ heading: "Stadt", links }]} />);
  for (const word of ["müll", "MULL", "Muell", "papier mull"]) {
    type(word);
    expect(found(), word).toEqual(["Müll und Papier"]);
  }
  type("strassen");
  expect(found()).toEqual(["Straßen"]);
});

it("takes a group's name for all of its pages", () => {
  render(<SiteFooterDirectory />);
  type("libraries");
  expect(found()).toEqual(data.groups[6]?.links.map(({ label }) => label));
});

it("says that nothing is there, and where else to look", () => {
  const { rerender } = render(<SiteFooterDirectory />);
  type("dragons");
  expect(screen.getByText("None of these pages is called “dragons”.")).toBeTruthy();
  expect(screen.getAllByRole("link", { name: "The full site map" })).toHaveLength(2);
  rerender(<SiteFooterDirectory searchAction="/search" />);
  const all = screen.getByRole("link", { name: "Search the whole site" });
  expect(all.getAttribute("href")).toBe("/search?q=dragons");
  type("");
  expect(screen.getByRole("navigation", { name: "Footer" })).toBeTruthy();
});

it("sends the words to the site's search, and nothing without one", () => {
  const { rerender } = render(<SiteFooterDirectory />);
  const form = () => screen.getByRole("searchbox").closest("form") as HTMLFormElement;
  const isSent = () => fireEvent.submit(form());
  type("bins");
  expect(isSent()).toBe(false);
  rerender(<SiteFooterDirectory searchAction="/search" />);
  expect(form().getAttribute("action")).toBe("/search");
  expect(new FormData(form()).get("q")).toBe("bins");
});

it("opens and folds a group on a phone, the first two being open", () => {
  render(<SiteFooterDirectory />);
  const heads = screen.getAllByRole("button").filter((one) => one.hasAttribute("aria-expanded"));
  const open = () => heads.map((head) => head.getAttribute("aria-expanded") === "true");
  expect(open().slice(0, 4)).toEqual([true, true, false, false]);
  fireEvent.click(heads[2] as HTMLElement);
  fireEvent.click(heads[0] as HTMLElement);
  expect(open().slice(0, 4)).toEqual([false, true, true, false]);
});

it("keeps a group as somebody left it when another one goes or comes", () => {
  const group = (heading: string) => ({
    heading,
    links: [{ label: `About ${heading}`, href: "/" }],
  });
  const all = ["Bins", "Tax", "Schools", "Streets"].map(group);
  const open = () =>
    screen
      .getAllByRole("button", { expanded: true })
      .map((button) => button.textContent)
      .filter((name) => all.some(({ heading }) => heading === name));
  const { rerender } = render(<SiteFooterDirectory groups={all} openOnPhone={2} />);
  fireEvent.click(screen.getByRole("button", { name: "Tax" }));
  fireEvent.click(screen.getByRole("button", { name: "Streets" }));
  expect(open()).toEqual(["Bins", "Streets"]);
  rerender(<SiteFooterDirectory groups={all.slice(1)} openOnPhone={1} />);
  expect(open()).toEqual(["Streets"]);
  rerender(<SiteFooterDirectory groups={all.slice(3)} openOnPhone={1} />);
  expect(open()).toEqual(["Streets"]);
});
