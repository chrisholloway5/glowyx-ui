// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { NotFoundPage } from "./not-found-page";
import { NotFoundPageAddress } from "./not-found-page-address";
import * as data from "./not-found-page-data";
import { closestPages, readable } from "./not-found-page-guess";

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
  Reflect.deleteProperty(document, "referrer");
  vi.restoreAllMocks();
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

  it("is up to three, when they are equally near, and none when more are", () => {
    const list = ["helpers", "a-house", "the-press", "nobody"].map((whom) => ({
      title: whom,
      href: `/guides/invite-${whom}`,
    }));
    expect(guess("/guides/invite", list.slice(0, 3))).toEqual(["helpers", "a-house", "the-press"]);
    expect(guess("/guides/invite", list)).toEqual([]);
    expect(guess("/guides/invite-helper", list)).toEqual(["helpers"]);
  });

  const among = (from: string, ...hrefs: string[]) =>
    closestPages(
      from,
      hrefs.map((href) => ({ title: href, href })),
    ).map(({ href }) => href);

  it.each([
    // Each has a word that the other lacks, however long the rest is.
    ["/guides/getting-started-with-react", "/guides/getting-started-with-vue"],
    ["/stores/opening-hours-berlin", "/stores/opening-hours-munich"],
    ["/help/export-contacts", "/help/import-contacts"],
    ["/account/sign-up", "/account/sign-in"],
    ["/docs/css", "/docs/cms"],
    // The year or the version is the folder's.
    ["/2025/programme", "/2026/programme"],
    ["/docs/v1/install", "/docs/v2/install"],
    // Other vowels, or another sound: the marks belong to the word.
    ["/\u0915\u093e\u0932\u093e", "/\u0915\u0940\u0932\u0940"],
    ["/\u30d0\u30b9", "/\u30cf\u30b9"],
  ])("of %s isn't %s", (from, other) => {
    expect(among(from, other)).toEqual([]);
  });

  it("goes by the folder where many pages have the same name", () => {
    const list = ["vue", "svelte", "angular", "react"].map((name) => `/docs/${name}/install`);
    expect(among("/docs/raect/install", ...list)).toEqual(["/docs/react/install"]);
    expect(among("/docs/react/instal", ...list)).toEqual(["/docs/react/install"]);
    expect(among("/en/prcing", "/de/pricing", "/en/pricing")).toEqual(["/en/pricing"]);
  });

  it("reads the whole addresses of a sitemap, and names a page once", () => {
    const site = "https://loomferry.example";
    expect(among("/prcing", `${site}/pricing`, "/pricing/", `${site}/`)).toEqual([
      `${site}/pricing`,
    ]);
    expect(among("/pricing", `${site}/pricing`)).toEqual([]);
  });
});

it("shows an address as people read it, unless a sign in it can't be seen", () => {
  expect(readable("/f%C3%BChrung?a=1#b")).toBe("/führung");
  expect(readable("/%E0%A4%A")).toBe("/%E0%A4%A");
  expect(readable("/a%E2%80%AEb")).toBe("/a%E2%80%AEb");
  expect(readable("/a\u202eb")).toBe("/a%E2%80%AEb");
});

it("keeps markup in the address as text", () => {
  render(<NotFoundPage address={"/%3Cimg%20src=x%20onerror=alert(1)%3E"} />);
  expect(screen.getByText("/<img src=x onerror=alert(1)>")).toBeTruthy();
  expect(document.querySelector("img")).toBeNull();
});

describe("the address in the window", () => {
  const address = (list?: typeof pages) => (
    <StrictMode>
      <NotFoundPageAddress
        address={undefined}
        pages={list}
        removed={undefined}
        locale="en-US"
        labels={undefined}
      >
        <p>{text.description}</p>
      </NotFoundPageAddress>
    </StrictMode>
  );

  it("is unknown to the server, which says the sentence, and known when the script is there", async () => {
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    history.replaceState(null, "", "/prcing?from=mail");
    const place = document.body.appendChild(document.createElement("div"));
    place.innerHTML = renderToString(address());
    expect(place.textContent).toBe(text.description);
    const root = await act(async () => hydrateRoot(place, address()));
    expect(within(place).getByText("/prcing")).toBeTruthy();
    expect(within(place).getByRole("link", { name: "Prices" })).toBeTruthy();
    expect(complaint).not.toHaveBeenCalled();
    act(() => root.unmount());
    place.remove();
  });

  it("is compared once, however often what it stands in is drawn", () => {
    history.replaceState(null, "", "/prcing");
    let reads = 0;
    const list = [
      {
        title: "Prices",
        get href() {
          reads++;
          return "/pricing";
        },
      },
    ];
    const { rerender } = render(address(list));
    rerender(address(list));
    const drawn = reads;
    rerender(address(list));
    // Only its link asks again where it leads, and strict mode asks twice.
    expect(reads - drawn).toBeLessThanOrEqual(4);
  });
});

it("says since when a page is gone, and what is in its place", () => {
  render(<NotFoundPage address="/plans/club/" />);
  expect(screen.getByText(/took this page down on June 30, 2026/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "The plan House" }).getAttribute("href")).toBe(
    "/pricing",
  );
  expect(screen.queryByRole("heading", { name: labels.guess })).toBeNull();
});

it("leads to the start page where no list of pages stands", () => {
  render(<NotFoundPage look="picture" address="/xq/zzkw" search={null} />);
  expect(screen.getByRole("link", { name: action.label }).getAttribute("href")).toBe(action.href);
});

it("may list two ways to one page", () => {
  const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
  render(
    <NotFoundPage
      popular={["Prices", "Plans"].map((title) => ({ title, href: "/pricing" }))}
      address="/xq/zzkw"
    />,
  );
  expect(complaint).not.toHaveBeenCalled();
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
