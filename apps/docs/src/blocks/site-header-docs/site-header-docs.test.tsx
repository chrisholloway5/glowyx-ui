// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderDocs } from "./site-header-docs";
import * as data from "./site-header-docs-data";
import { findPages } from "./site-header-docs-find";
import { pageIn, partsIn, placeIn } from "./site-header-docs-places";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const { labels, versions, parts } = data;
const old = versions[1] as data.DocsVersion;

testSectionContract(SiteHeaderDocs, {
  landmark: "banner",
  level: 0,
  looks: [{ path: "/docs/2/write-together" }, { path: "/docs/api/documents", results: "/search" }],
  optional: { brand: null, parts: [], links: [], source: null },
  data,
  // The menu, the sheet and the search say these once they are open.
  later: textsIn(versions),
});

describe("the version", () => {
  it("follows from the address, also where one folder lies in another", () => {
    const at = (path?: string) => {
      const { version, page } = placeIn(versions, path);
      return [version?.id, page];
    };
    expect(at("/docs/write-together")).toEqual(["3.2", "write-together"]);
    expect(at("/docs/2/write-together/?from=mail#top")).toEqual(["2.8", "write-together"]);
    expect(at("/docs/2")).toEqual(["2.8", ""]);
    expect(at("/docs/2024-review")).toEqual(["3.2", "2024-review"]);
    expect(at("/changelog")).toEqual(["3.2", undefined]);
    expect(at()).toEqual(["3.2", undefined]);
    expect(placeIn([{ id: "1", folder: "/", pages: ["start"] }], "/start").page).toBe("start");
  });

  it("keeps the page in another version, or says that it has none", () => {
    const [newest, , oldest] = versions as [data.DocsVersion, data.DocsVersion, data.DocsVersion];
    expect(pageIn(newest, "write-together")).toEqual({
      href: "/docs/write-together",
      isThere: true,
    });
    expect(pageIn(oldest, "write-together")).toEqual({ href: "/docs/1/start", isThere: false });
    expect(pageIn(oldest, undefined)).toEqual({ href: "/docs/1/start", isThere: true });
  });

  it("leads out of an old one, to the same page of the newest", () => {
    const { rerender } = render(<SiteHeaderDocs path="/docs/2/write-together" />);
    expect(screen.getByRole("button", { name: /^Version 2.8, Security fixes/ })).toBeDefined();
    const out = () => screen.getByRole("link", { name: /in 3\.2|to 3\.2/ });
    expect(out().getAttribute("href")).toBe("/docs/write-together");
    // Gone from the newest: its first page.
    const gone = [versions[0], { ...old, pages: ["start", "gone"] }] as data.DocsVersion[];
    rerender(<SiteHeaderDocs versions={gone} path="/docs/2/gone" />);
    expect(out().textContent).toBe("Go to 3.2, where this page is gone");
    expect(out().getAttribute("href")).toBe("/docs/start");
    rerender(<SiteHeaderDocs path="/docs/write-together" />);
    expect(screen.queryByText(/This page in|Go to/)).toBeNull();
  });
});

it("marks the part that the page is in, and leaves out a part that a version lacks", () => {
  const partsAt = (path: string) => partsIn(parts, placeIn(versions, path).version, path);
  const current = (path: string) =>
    partsAt(path)
      .filter(({ isCurrent }) => isCurrent)
      .map(({ label }) => label);
  expect(current("/docs/write-together")).toEqual(["Guide"]);
  expect(current("/docs/api/people")).toEqual(["API"]);
  expect(current("/docs/2/api/documents")).toEqual(["API"]);
  expect(current("/changelog/3-2")).toEqual(["Changelog"]);
  expect(current("/forum")).toEqual([]);
  expect(partsAt("/docs/1/start").map(({ label, href }) => [label, href])).toEqual([
    ["Guide", "/docs/1/start"],
    ["Changelog", "/changelog"],
  ]);
});

describe("the search", () => {
  const index = versions[0]?.index as readonly data.SearchEntry[];
  const found = (words: string) =>
    findPages(index, words).found.map(({ title, heading }) => heading ?? title);

  it("finds pages and headings by all words, the title first", () => {
    expect(found("connection")[0]).toBe("When the connection breaks off");
    expect(found("write")[0]).toBe("Write together");
    expect(found("Write NETWORK")).toEqual(["When the connection breaks off"]);
    expect(found("(")).toEqual([]);
    expect(found("")).toHaveLength(index.filter(({ heading }) => !heading).length);
    expect(findPages([{ title: "Résumé", href: "/r" }], "resume").found).toHaveLength(1);
  });

  it("guesses when nothing has the words", () => {
    const { found: near, isGuess } = findPages(index, "instal it now");
    expect([near.length > 0, isGuess]).toEqual([false, false]);
    expect(findPages(index, "comnts")).toMatchObject({ isGuess: true });
  });

  it("opens with a press and with Ctrl K, and shows links", async () => {
    installObserverMocks();
    render(<SiteHeaderDocs path="/docs/start" results="/search" />);
    fireEvent.click(screen.getByRole("button", { name: labels.search }));
    const field = await screen.findByRole("combobox", { name: labels.search });
    fireEvent.change(field, { target: { value: "together" } });
    const hit = await screen.findByRole("option", { name: /^Write togetherGuide, Write/ });
    expect(hit.getAttribute("href")).toBe("/docs/write-together");
    const all = screen.getByRole("link", { name: "All results for “together”" });
    expect(all.getAttribute("href")).toBe("/search?q=together");
    fireEvent.keyDown(field, { key: "k", ctrlKey: true });
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    expect(await screen.findByRole("dialog", { name: labels.search })).toBeDefined();
  });

  it("adds the words to an address of results that asks for something already", async () => {
    installObserverMocks();
    render(<SiteHeaderDocs path="/docs/start" results="/search?in=docs" />);
    fireEvent.click(screen.getByRole("button", { name: labels.search }));
    const field = await screen.findByRole("combobox", { name: labels.search });
    fireEvent.change(field, { target: { value: "together" } });
    const all = await screen.findByRole("link", { name: "All results for “together”" });
    expect(all.getAttribute("href")).toBe("/search?in=docs&q=together");
  });

  it("fetches the file of a version once somebody searches, and tries again", async () => {
    installObserverMocks();
    const fetching = vi.fn<typeof fetch>().mockRejectedValueOnce(new Error("offline"));
    fetching.mockResolvedValue(new Response(JSON.stringify([{ title: "Paper", href: "/paper" }])));
    vi.stubGlobal("fetch", fetching);
    const own = [{ id: "1", folder: "/docs", pages: ["start"], index: "/search/1.json" }];
    render(<SiteHeaderDocs versions={own} path="/docs/start" />);
    expect(fetching).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: labels.search }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByRole("button", { name: labels.retry }));
    expect(await within(dialog).findByRole("option", { name: "Paper" })).toBeDefined();
    expect(fetching.mock.calls.map(([address]) => address)).toEqual([
      "/search/1.json",
      "/search/1.json",
    ]);
  });

  it("isn't there for a version without an index", () => {
    render(<SiteHeaderDocs versions={[{ id: "1", folder: "/docs", pages: ["start"] }]} />);
    expect(screen.queryByRole("button", { name: labels.search })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Version/ })).toBeNull();
  });
});
