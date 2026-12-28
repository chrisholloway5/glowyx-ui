// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterPublication } from "./site-footer-publication";
import * as data from "./site-footer-publication-data";

afterEach(cleanup);

const { empty, invalid, failed, wrong, edit, sample } = data.labels;
const [newest, second, ...others] = data.pieces;

testSectionContract(SiteFooterPublication, {
  landmark: "contentinfo",
  optional: {
    name: null,
    motto: null,
    action: null,
    pieces: [],
    topics: [],
    correction: null,
    letter: false,
    rights: null,
    legal: [],
  },
  data,
  // The last one steps in for a piece that somebody has just read.
  later: [others.at(-1)?.title ?? "", empty, invalid, failed, wrong, edit, sample],
});

const titles = () =>
  within(screen.getByRole("navigation", { name: "Footer" }))
    .getAllByRole("list")[0]
    ?.querySelectorAll("a") ?? [];
const names = () => [...titles()].map((link) => link.textContent);

it("offers the five newest, and not the one that people have just read", () => {
  const { rerender } = render(<SiteFooterPublication pieces={[...data.pieces].reverse()} />);
  expect(names()).toEqual(data.pieces.slice(0, 5).map(({ title }) => title));
  rerender(<SiteFooterPublication reading={newest?.id} />);
  expect(names()).toEqual([second, ...others].map((piece) => piece?.title));
});

it("writes the day of a moment in the paper's zone", () => {
  const late = { ...data.pieces[0], published: "2026-06-08T23:30:00Z" } as data.FooterPiece;
  render(<SiteFooterPublication pieces={[late]} timeZone="Europe/London" />);
  expect(titles()[0]?.parentElement?.querySelector("time")?.textContent).toBe("9 Jun");
});

it("says who answers for the paper before anything else about it", () => {
  render(<SiteFooterPublication paper={{ ...data.paper, more: undefined }} />);
  const list = screen.getByRole("heading", { name: data.labels.paper }).nextElementSibling;
  const links = within(list as HTMLElement).getAllByRole("link");
  expect(links.map((link) => link.textContent)).toEqual(["Who makes it", "Corrections"]);
});

it("says where the email went, that it is a sample, and lets people change the address", async () => {
  render(<SiteFooterPublication />);
  const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: data.labels.email });
  fireEvent.click(screen.getByRole("button", { name: data.labels.subscribe }));
  expect(await screen.findByText(empty)).toBeDefined();
  fireEvent.change(field(), { target: { value: "ines@kelpworth.example" } });
  fireEvent.click(screen.getByRole("button", { name: data.labels.subscribe }));
  const answer = await screen.findByText(/Look into your email/, undefined, { timeout: 4000 });
  expect(answer.textContent).toContain(sample);
  fireEvent.click(screen.getByRole("button", { name: edit }));
  expect(field().value).toBe("ines@kelpworth.example");
});
