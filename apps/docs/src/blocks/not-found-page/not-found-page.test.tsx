// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { NotFoundPage } from "./not-found-page";
import * as data from "./not-found-page-data";
import { closestPages, readable } from "./not-found-page-guess";

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
  Reflect.deleteProperty(document, "referrer");
});

const { action, labels, pages, popular, removed, report, text } = data;

testSectionContract(NotFoundPage, {
  level: 1,
  looks: [{ look: "plain" }, { look: "picture" }],
  optional: {
    code: null,
    description: null,
    search: null,
    popular: [],
    picture: null,
    action: null,
  },
  data,
  // What another address shows, or another look, or somebody whom a link of this site led here.
  later: [
    text.description,
    action.label,
    report.label,
    ...pages.slice(popular.length).map(({ title }) => title),
    ...removed.flatMap(({ instead }) => instead?.title ?? []),
  ],
});

describe("the guess", () => {
  const guess = (from: string, list = pages) => closestPages(from, list).map(({ title }) => title);

  it.each([
    // Two letters that changed places, one that is missing, one too many.
    ["/guides/prnit-the-day-plan", "Print the day plan"],
    ["/prcing", "Prices"],
    ["/contactt/", "Write to us"],
    // Another folder, an old ending, other signs between the words, capitals.
    ["/help/print-the-day-plan.html", "Print the day plan"],
    ["/guides/Print_The%20Day%20Plan?from=mail", "Print the day plan"],
    ["/guides/printthedayplan", "Print the day plan"],
    // A word that was left out, words in another order, and a link that was cut off.
    ["/guides/print-day-plan", "Print the day plan"],
    ["/guides/day-plan-print", "Print the day plan"],
    ["/guides/invite-yo", "Invite your helpers"],
  ])("of %s is %s", (from, title) => {
    expect(guess(from)).toEqual([title]);
  });

  it.each(["/", "", "/xq/zzkw", "/guides/", "/guides/xqzt", "/wp-login.php", "/%E0%A4%A", "/plan"])(
    "of %s is nothing",
    (from) => {
      expect(guess(from)).toEqual([]);
    },
  );

  it("takes no other year, nor the page itself", () => {
    const list = [2025, 2026].map((year) => ({ title: `${year}`, href: `/season-${year}` }));
    expect(guess("/season-2024", list)).toEqual([]);
    expect(guess("/season-2026", list)).toEqual([]);
  });

  it("is up to three, when they are equally near", () => {
    const list = ["helpers", "a-house", "the-press", "nobody"].map((whom) => ({
      title: whom,
      href: `/guides/invite-${whom}`,
    }));
    expect(guess("/guides/invite", list)).toEqual(["helpers", "a-house", "the-press"]);
    expect(guess("/guides/invite-helper", list)).toEqual(["helpers"]);
  });
});

it("shows an address as people read it, unless a sign in it can't be seen", () => {
  expect(readable("/f%C3%BChrung?a=1#b")).toBe("/führung");
  expect(readable("/%E0%A4%A")).toBe("/%E0%A4%A");
  expect(readable("/a%E2%80%AEb")).toBe("/a%E2%80%AEb");
});

it("keeps markup in the address as text", () => {
  render(<NotFoundPage address={"/%3Cimg%20src=x%20onerror=alert(1)%3E"} />);
  expect(screen.getByText("/<img src=x onerror=alert(1)>")).toBeTruthy();
  expect(document.querySelector("img")).toBeNull();
});

it("reads the address from the window, and the server says nothing about it", () => {
  const page = <NotFoundPage address={undefined} />;
  expect(renderToString(page)).toContain(labels.search);
});

it("says since when a page is gone, and what is in its place", () => {
  render(<NotFoundPage address="/plans/club/" />);
  expect(screen.getByText(/took this page down on June 30, 2026/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "The plan House" }).getAttribute("href")).toBe(
    "/pricing",
  );
  expect(screen.queryByRole("heading", { name: labels.guess })).toBeNull();
});

it("asks a search with a form, which works without script", () => {
  render(<NotFoundPage search={{ action: "/search", name: "words" }} />);
  const form = screen.getByRole("searchbox", { name: labels.search }).closest("form");
  expect(form?.getAttribute("action")).toBe("/search");
  expect(form?.method).toBe("get");
  expect(new FormData(form as HTMLFormElement).has("words")).toBe(true);
});

it("lists the pages that most people look for", () => {
  render(<NotFoundPage />);
  const rows = within(screen.getAllByRole("list").at(-1) as HTMLElement).getAllByRole("link");
  expect(rows.map((row) => row.getAttribute("href"))).toEqual(popular.map(({ href }) => href));
});

it("offers to tell you only when a link of this site led here", () => {
  const from = (referrer: string) => {
    cleanup();
    Object.defineProperty(document, "referrer", { value: referrer, configurable: true });
    history.replaceState(null, "", "/prcing");
    render(<NotFoundPage />);
    return screen.queryByRole("link", { name: report.label })?.getAttribute("href");
  };
  expect(from("")).toBeUndefined();
  expect(from("https://elsewhere.example/links")).toBeUndefined();
  const letter = from(`${location.origin}/news?a=1&b=2`);
  expect(letter).toMatch(/^mailto:hello@loomferry\.example\?subject=/);
  expect(new URLSearchParams(letter?.split("?")[1]).get("body")).toBe(
    `${location.origin}/news?a=1&b=2\n${location.origin}/prcing`,
  );
});
