// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderSimple } from "./site-header-simple";
import * as data from "./site-header-simple-data";

afterEach(cleanup);

testSectionContract(SiteHeaderSimple, {
  landmark: "banner",
  level: 0,
  looks: [{ align: "center" }, { align: "end" }, { pending: true }, { variant: "line" }],
  optional: { signIn: null, start: null },
  data,
});

const bar = () => screen.getByRole("banner");
const inBar = (name: string) => within(bar()).queryByRole("link", { name });

it("marks a page and those below it, and none that only begins with the same letters", () => {
  const links = [
    { label: "Pricing", href: "/pricing" },
    { label: "Help", href: "/help" },
  ];
  const { rerender } = render(<SiteHeaderSimple links={links} path="/pricing/teams" />);
  const current = () => bar().querySelector("[aria-current=page]")?.textContent ?? null;
  expect(current()).toBe("Pricing");
  rerender(<SiteHeaderSimple links={links} path="/p" />);
  expect(current()).toBeNull();
});

it("holds the same pages and both buttons in its sheet", async () => {
  render(<SiteHeaderSimple />);
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  const sheet = await screen.findByRole("dialog");
  const names = within(sheet)
    .getAllByRole("link")
    .map((link) => link.textContent);
  expect(names).toEqual([...data.links.map(({ label }) => label), "Sign in", "Try it"]);
});

it("offers no way in to somebody who is signed in, nor while nobody knows", () => {
  const { rerender } = render(<SiteHeaderSimple pending />);
  expect([inBar("Sign in"), inBar("Try it")]).toEqual([null, null]);
  rerender(<SiteHeaderSimple account={<a href="/me">Your account</a>} />);
  expect([inBar("Sign in"), inBar("Try it")]).toEqual([null, null]);
  expect(inBar("Your account")).not.toBeNull();
  rerender(<SiteHeaderSimple />);
  expect(inBar("Sign in")).not.toBeNull();
});

it("has neither a navigation nor a sheet without links", () => {
  render(<SiteHeaderSimple links={[]} />);
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
  expect(inBar("Sign in")).not.toBeNull();
  cleanup();
  render(<SiteHeaderSimple links={[]} signIn={null} start={null} />);
  expect(document.querySelector("[data-slot=navbar-actions]")).toBeNull();
});

it("gives long words more room before it writes them in the bar", () => {
  const from = () =>
    Number(
      screen
        .getByRole("navigation", { name: "Main" })
        .className.match(/(?:^|\s)@max-\[(\d+)rem\]\/bar:hidden/)?.[1],
    );
  const links = (label: string) =>
    [1, 2, 3, 4].map((n) => ({ label: `${label}${n}`, href: `/${n}` }));
  const widths = ["Help", "Documentation", "帮助帮助帮助帮助"].map((label) => {
    cleanup();
    render(<SiteHeaderSimple links={links(label)} />);
    return from();
  });
  expect(widths[1]).toBeGreaterThan(widths[0] as number);
  expect(widths[2]).toBeGreaterThan(widths[0] as number);
});

/** The width of the bar from which the links stand in it, or none if they never do. */
const linksFrom = () => {
  const { className } = screen.getByRole("navigation", { name: "Main" });
  if (/(?:^|\s)hidden(?:\s|$)/.test(className)) return undefined;
  return Number(className.match(/(?:^|\s)@max-\[(\d+)rem\]\/bar:hidden/)?.[1]);
};

it("keeps more links than any bar has room for in the sheet, and the quiet button in the bar", () => {
  const links = Array.from({ length: 14 }, (_, n) => ({ label: `Department ${n}`, href: `/${n}` }));
  render(<SiteHeaderSimple links={links} />);
  expect(linksFrom()).toBeUndefined();
  expect(screen.getByRole("button", { name: "Menu" }).className).not.toMatch(/\/bar:hidden/);
  expect(inBar("Sign in")?.className).toContain("@max-[48rem]/bar:hidden");
});

it("leaves a wide logo and words in capitals the room that they take", () => {
  render(<SiteHeaderSimple />);
  const usual = linksFrom() as number;
  cleanup();
  render(<SiteHeaderSimple logoWidth={17} />);
  expect(linksFrom()).toBeGreaterThan(usual);
  cleanup();
  const loud = data.links.map(({ label, href }) => ({ label: label.toUpperCase(), href }));
  render(<SiteHeaderSimple links={loud} />);
  expect(linksFrom()).toBeGreaterThan(usual);
});

it("has a sheet without links where two long buttons don't fit on a phone", async () => {
  const signIn = { label: "Anmelden", href: "/in" };
  const start = { label: "Kostenlos registrieren", href: "/new" };
  render(<SiteHeaderSimple links={[]} signIn={signIn} start={start} />);
  expect(inBar("Anmelden")?.className).toMatch(/@max-\[\d+rem\]\/bar:hidden/);
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  const sheet = await screen.findByRole("dialog");
  expect(within(sheet).queryByRole("navigation")).toBeNull();
  expect(
    within(sheet)
      .getAllByRole("link")
      .map((link) => link.textContent),
  ).toEqual(["Anmelden", "Kostenlos registrieren"]);
});
