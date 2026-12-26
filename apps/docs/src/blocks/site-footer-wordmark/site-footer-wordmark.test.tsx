// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterWordmark } from "./site-footer-wordmark";
import * as data from "./site-footer-wordmark-data";

afterEach(cleanup);

testSectionContract(SiteFooterWordmark, {
  landmark: "contentinfo",
  looks: [
    { tone: "inverse" },
    { look: "outline" },
    { reveals: false },
    { wordmark: { name: "Haddad Lettering", short: "Haddad" } },
  ],
  optional: { title: null, lists: [], legal: [], wordmark: null },
  data,
});

it("says the name once: the large letters are for the eyes alone", () => {
  render(<SiteFooterWordmark rights={null} title={null} />);
  const footer = screen.getByRole("contentinfo");
  const letters = within(footer).getAllByText("Sillmoor");
  const heard = letters.filter((one) => !one.closest("[aria-hidden=true]"));
  expect(letters).toHaveLength(2);
  expect(heard).toHaveLength(1);
  expect(heard[0]?.closest("a")?.getAttribute("href")).toBe("/");
});

it("draws a short name for a phone beside the long one, and only then", () => {
  const { container, rerender } = render(<SiteFooterWordmark />);
  const drawn = () =>
    [...container.querySelectorAll("[aria-hidden] > * > * > [dir=auto]")].map(
      (letters) => letters.textContent,
    );
  expect(drawn()).toEqual(["Sillmoor"]);
  rerender(<SiteFooterWordmark wordmark={{ name: "Haddad Lettering", short: "Haddad" }} />);
  expect(drawn()).toEqual(["Haddad Lettering", "Haddad"]);
});

it("keeps a line of an address as text", () => {
  render(<SiteFooterWordmark />);
  expect(screen.getByText("9000 Ghent").closest("a")).toBeNull();
  expect(screen.getByRole("link", { name: "hello@sillmoor.example" })).toBeDefined();
});
