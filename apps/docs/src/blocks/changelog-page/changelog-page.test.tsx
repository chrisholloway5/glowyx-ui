// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ChangelogPage } from "./changelog-page";
import * as data from "./changelog-page-data";

// A page of its own for each test: what one of them has searched for is still on its way into the address.
let page = 0;
beforeEach(() => history.replaceState(null, "", `/${++page}`));
afterEach(cleanup);

const { labels, releases } = data;

testSectionContract(ChangelogPage, {
  level: 1,
  optional: { description: null, follow: [] },
  data,
  addresses: releases.map(({ id }) => id),
});

const titles = () =>
  screen.getAllByRole("heading", { level: 2 }).map(({ textContent }) => textContent);
const search = (words: string) =>
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: words } });

it("counts a single change as people say it", () => {
  expect(labels.found(1, 21)).toBe("1 of 21 changes");
  expect(labels.found(1, 1)).toBe("1 of 1 change");
});

it("leaves only the lines of one kind, and says how many", () => {
  render(<ChangelogPage />);
  fireEvent.click(screen.getByRole("radio", { name: labels.kinds.fixed }));
  expect(screen.getByText(labels.found(8, 21)).getAttribute("role")).toBe("status");
  expect(titles()).toEqual(
    releases.filter(({ changes }) => changes?.fixed).map(({ title }) => title),
  );
  expect(screen.queryAllByRole("list", { name: labels.kinds.new })).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: labels.reset }));
  expect(titles()).toHaveLength(releases.length);
  expect(screen.queryByText(/changes$/)).toBeNull();
});

it("finds words in any order, and all of a release whose title has them", () => {
  render(<ChangelogPage />);
  search("PHONES two");
  expect(titles()).toEqual(["Guests counted at two doors", "Works in the cellar"]);
  const [all, one] = screen.getAllByRole("listitem").filter(({ id }) => id);
  expect(within(all as HTMLElement).getAllByRole("list")).toHaveLength(2);
  expect(within(one as HTMLElement).getAllByRole("list")).toHaveLength(1);
  search("zeppelin");
  expect(screen.queryAllByRole("heading", { level: 2 })).toEqual([]);
  expect(screen.getByText(labels.nothing).getAttribute("role")).toBe("status");
});

it("begins with what the address asks for", async () => {
  history.replaceState(null, "", "/linked?kind=better&q=accents");
  await act(async () => render(<ChangelogPage />));
  expect(titles()).toEqual(["Find what you half remember"]);
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("accents");
});

it("leads to a page that tells more, also from among what was found", () => {
  render(<ChangelogPage />);
  const link = releases[0]?.link;
  const leads = () => screen.getByRole("link", { name: link?.label }).getAttribute("href");
  expect(leads()).toBe(link?.href);
  search("another house");
  expect(leads()).toBe(link?.href);
});

it("has the earlier releases in the page, and moves the focus to the first that the button shows", () => {
  render(<ChangelogPage first={3} />);
  const items = screen.getAllByRole("listitem").filter(({ id }) => id);
  expect(items.map(({ id }) => id)).toEqual(releases.map(({ id }) => id));
  const folded = () => items.filter(({ className }) => className.includes("hidden")).length;
  expect(folded()).toBe(4);
  fireEvent.click(screen.getByRole("button", { name: labels.earlier }));
  expect(folded()).toBe(1);
  expect(document.activeElement).toBe(items[3]);
  fireEvent.click(screen.getByRole("button", { name: labels.earlier }));
  expect(folded()).toBe(0);
  expect(screen.queryByRole("button", { name: labels.earlier })).toBeNull();
});
