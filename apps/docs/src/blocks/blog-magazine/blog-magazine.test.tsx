// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { BlogMagazine } from "./blog-magazine";
import * as sample from "./blog-magazine-data";
import { BlogMagazineFresh } from "./blog-magazine-fresh";
import * as words from "./blog-magazine-words";
import { clockOf, newestFirst, zonesOf } from "./blog-magazine-zones";

const data = { ...words, ...sample };
const { labels, pieces, briefs, topics } = data;
const left = "One day at the fish market, from three in the morning";

testSectionContract(BlogMagazine, {
  looks: [{ briefs: [] }, { opinions: [] }, { briefs: [], opinions: [], topics: [] }, { fresh: 2 }],
  optional: { lead: null, beside: [], briefsHref: null, portraits: {} },
  data,
  later: [
    labels.none,
    labels.show,
    // The one that is left of the harbour, whose name stands nowhere then.
    left,
    "Harbour",
    // Who wrote a piece stands only beside those with a picture or a face.
    "Marta Ellingrud",
    "Letters",
    "Books",
  ],
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const headings = (level: number) =>
  screen.getAllByRole("heading", { level }).map((heading) => heading.textContent);
const hrefs = () => screen.getAllByRole("link").map((link) => link.getAttribute("href"));
const titled = (id: string, more: Partial<sample.MagazinePiece> = {}): sample.MagazinePiece => ({
  id,
  href: `#${id}`,
  title: `The piece ${id}`,
  summary: "",
  topics: topics.slice(0, 1),
  authors: [],
  published: "2026-06-01",
  ...more,
});

describe("BlogMagazine", () => {
  it("shows each piece once, and leaves out the subject that has only one left", () => {
    render(<BlogMagazine />);
    const all = hrefs();
    expect(new Set(all).size).toBe(all.length);
    const shown = pieces.filter(({ href }) => all.includes(href));
    expect(pieces.filter((piece) => !shown.includes(piece)).map(({ title }) => title)).toEqual([
      left,
    ]);
    expect(screen.queryByRole("heading", { name: "Harbour" })).toBeNull();
  });

  it("has the order of a phone in the page: lead, briefs, opinions, subjects", () => {
    render(<BlogMagazine />);
    expect(headings(3)).toEqual([
      "The ferry will stop here again, on Sundays",
      labels.briefs,
      labels.opinions,
      "Boats",
      "Workshop",
      "Kitchen",
    ]);
    expect(headings(4).slice(0, 3)).toEqual([
      "You wrote: the right way to coil a rope",
      "A cookbook with no pictures and no patience",
      "Back in the water",
    ]);
  });

  it("puts the newest on top once the one that was chosen is gone, and never an opinion", () => {
    render(
      <BlogMagazine
        pieces={[
          titled("old", { published: "2026-01-01" }),
          titled("new", { published: "2026-06-02" }),
          titled("view", { published: "2026-06-08" }),
        ]}
        lead="gone"
        opinions={["view"]}
      />,
    );
    expect(headings(3)[0]).toBe("The piece new");
    expect(headings(4)).toEqual(["The piece view"]);
  });

  it("writes the time of what is of today and the day of the rest, on the paper's clock", () => {
    render(
      <BlogMagazine
        now="2026-06-09T13:45:00Z"
        timeZone="Europe/London"
        briefs={[
          { id: "a", href: "#a", title: "Late", published: "2026-06-08T22:30:00Z" },
          { id: "b", href: "#b", title: "Early", published: "2026-06-08T23:30:00Z" },
          { id: "c", href: "#c", title: "Noon", published: "2026-06-09T11:10:00+00:00" },
          { id: "d", href: "#d", title: "Long ago", published: "2025-12-09" },
        ]}
      />,
    );
    expect(screen.getByRole("status").textContent).toBe("As of 14:45 on Tuesday, 9 June 2026");
    const rows = within(
      screen.getAllByRole("list").find((list) => list.tagName === "OL") as Element as HTMLElement,
    );
    expect(rows.getAllByRole("listitem").map((row) => row.textContent)).toEqual([
      "Noon12:10",
      "Early00:30",
      "Late8 Jun",
      "Long ago9 Dec 2025",
    ]);
  });

  it("says below the lead what has changed, the newest first, and no more than three", () => {
    const updates = ["09:00", "12:30", "11:00", "10:00"].map((time) => ({
      time: `2026-06-09T${time}`,
      text: `Said at ${time}`,
    }));
    render(<BlogMagazine pieces={[titled("ferry", { updates })]} lead="ferry" />);
    const list = screen.getByRole("list", { name: labels.updates });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["12:30Said at 12:30", "11:00Said at 11:00", "10:00Said at 10:00"]);
    expect(screen.getByText(labels.updated, { exact: false }).textContent).toBe("Updated 12:30");
  });

  it("takes two changes of one minute, and a page whose time isn't known", () => {
    const noise = vi.spyOn(console, "error").mockImplementation(() => {});
    const updates = ["One", "Two"].map((text) => ({ time: "2026-06-09T09:00", text }));
    render(<BlogMagazine pieces={[titled("ferry", { updates })]} lead="ferry" now="2026-06-09" />);
    expect(
      within(screen.getByRole("list", { name: labels.updates })).getAllByRole("listitem"),
    ).toHaveLength(2);
    expect(screen.getByRole("status").textContent).not.toContain("00:00");
    expect(noise).not.toHaveBeenCalled();
    noise.mockRestore();
  });

  it("shows eight briefs of a busy day, and all of them where no page has the rest", () => {
    const busy = Array.from({ length: 30 }, (_, at) => ({
      id: `b${at}`,
      href: `#brief-${at}`,
      title: `Brief ${at}`,
      published: `2026-06-09T10:${10 + at}`,
    }));
    const count = () => hrefs().filter((href) => href?.startsWith("#brief-")).length;
    const { rerender } = render(<BlogMagazine briefs={busy} />);
    expect(count()).toBe(8);
    expect(screen.getByRole("link", { name: "Brief 29" })).toBeTruthy();
    rerender(<BlogMagazine briefs={busy} briefsHref={null} />);
    expect(count()).toBe(30);
  });

  it("has no picture on a quiet day", () => {
    const { container, rerender } = render(
      <BlogMagazine pieces={[titled("quiet", { media: null })]} topics={[]} />,
    );
    expect(container.querySelector("[data-slot=article-media]")).toBeNull();
    rerender(<BlogMagazine pieces={[titled("quiet")]} topics={[]} />);
    expect(container.querySelector("[data-slot=article-media]")).toBeTruthy();
  });

  it("says so as long as nothing has come out", () => {
    render(<BlogMagazine pieces={[]} briefs={[]} />);
    expect(screen.getByText(labels.none)).toBeTruthy();
    expect(screen.queryAllByRole("link")).toEqual([]);
  });
});

describe("zonesOf", () => {
  const none = { lead: null, beside: [], opinions: [], topics, briefs: [] };

  it("takes a piece that is in the list twice, or in two subjects, once", () => {
    const both = titled("both", { topics: topics.slice(0, 2), published: "2026-06-03" });
    const { lead, bands } = zonesOf(
      [
        titled("top", { published: "2026-06-08" }),
        both,
        both,
        titled("boat"),
        titled("tool", { topics: topics.slice(1, 2) }),
        titled("oil", { topics: topics.slice(1, 2) }),
      ],
      none,
    );
    expect(lead?.id).toBe("top");
    expect(bands.map((band) => band.pieces.map(({ id }) => id))).toEqual([
      ["both", "boat"],
      ["tool", "oil"],
    ]);
  });

  it("keeps a piece out of its subject that is a brief already, and a brief that is on top", () => {
    const list = ["a", "b", "c", "d"].map((id) => titled(id));
    const { briefs: shown, bands } = zonesOf(list, {
      ...none,
      lead: "a",
      briefs: list.slice(0, 2),
    });
    expect(shown.map(({ id }) => id)).toEqual(["b"]);
    expect(bands.flatMap((band) => band.pieces.map(({ id }) => id))).toEqual(["c", "d"]);
  });

  it("keeps the newest in its subject when an older one is on top", () => {
    const list = ["01", "05", "08", "03"].map((day) =>
      titled(day, { published: `2026-06-${day}` }),
    );
    const { lead, bands } = zonesOf(list, { ...none, lead: "01" });
    expect(lead?.id).toBe("01");
    expect(bands.map((band) => band.pieces.map(({ id }) => id))).toEqual([["08", "05", "03"]]);
  });

  it("gives back what belonged to a story that is gone", () => {
    const list = ["05", "08", "03"].map((day) => titled(day, { published: `2026-06-${day}` }));
    const { lead, beside, bands } = zonesOf(list, { ...none, lead: "gone", beside: ["08", "03"] });
    expect([lead?.id, beside]).toEqual(["08", []]);
    expect(bands.map((band) => band.pieces.map(({ id }) => id))).toEqual([["05", "03"]]);
  });

  it("shows a brief once that is in the list twice", () => {
    const list = ["a", "b"].map((id) => titled(id));
    const { briefs: shown } = zonesOf([], { ...none, briefs: [...list, ...list] });
    expect(shown.map(({ id }) => id)).toEqual(["a", "b"]);
  });

  it("has a large piece and three titles for a subject at most", () => {
    const { bands } = zonesOf(
      Array.from({ length: 9 }, (_, at) => titled(`${at}`)),
      none,
    );
    expect(bands.map((band) => band.pieces.length)).toEqual([4]);
  });
});

describe("newestFirst", () => {
  it("goes by the moment and not by how it is written", () => {
    const times = [
      "2026-06-09T10:30:00Z",
      "2026-06-09T12:15:00+02:00",
      "2026-06-09T09:00:00-02:00",
    ];
    expect(newestFirst(times, (time) => time, "UTC")).toEqual([times[2], times[0], times[1]]);
  });
});

describe("clockOf", () => {
  it("reads a moment with a zone on the paper's clock, and one without as it stands", () => {
    expect(clockOf("2026-01-09T23:30:00Z", "Asia/Tokyo")).toBe("08:30");
    expect(clockOf("2026-01-09T00:05:00+02:00", "Europe/London")).toBe("22:05");
    expect(clockOf("2026-01-09T07:05", "Asia/Tokyo")).toBe("07:05");
    expect(clockOf("2026-01-09")).toBe("");
  });
});

describe("BlogMagazineFresh", () => {
  const show = (ask: (since: string) => Promise<number>) => {
    vi.useFakeTimers();
    render(
      <BlogMagazineFresh since={data.now} time="14:45" count={0} ask={ask}>
        As of 14:45
      </BlogMagazineFresh>,
    );
    return screen.getByRole("status");
  };
  const wait = () => act(() => vi.advanceTimersByTimeAsync(120_000));

  it("asks every two minutes, and offers what has come out", async () => {
    const ask = vi.fn(async (_since: string) => 0);
    const status = show(ask);
    expect(ask).not.toHaveBeenCalled();
    await wait();
    expect(ask).toHaveBeenLastCalledWith(data.now);
    expect(status.textContent).toBe("As of 14:45");
    expect(screen.queryByRole("button")).toBeNull();
    ask.mockResolvedValue(1);
    await wait();
    expect(status.textContent).toBe("1 new piece since 14:45");
    ask.mockResolvedValue(3);
    await wait();
    expect(status.textContent).toBe("3 new pieces since 14:45");
    expect(screen.getByRole("button", { name: labels.show })).toBeTruthy();
  });

  it("begins anew when the page was put together anew", () => {
    const { rerender } = render(
      <BlogMagazineFresh since={data.now} time="14:45" count={3}>
        As of 14:45
      </BlogMagazineFresh>,
    );
    expect(screen.getByRole("button", { name: labels.show })).toBeTruthy();
    rerender(
      <BlogMagazineFresh since="2026-06-09T15:10" time="15:10" count={0}>
        As of 15:10
      </BlogMagazineFresh>,
    );
    expect(screen.getByRole("status").textContent).toBe("As of 15:10");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("stays as it is without a connection, and asks again", async () => {
    const ask = vi.fn(async (_since: string): Promise<number> => {
      throw new Error("offline");
    });
    const status = show(ask);
    await wait();
    expect(status.textContent).toBe("As of 14:45");
    ask.mockResolvedValue(2);
    await wait();
    expect(status.textContent).toBe("2 new pieces since 14:45");
  });
});

it("has the briefs of its own day in the sample", () => {
  expect(
    briefs.filter(({ published }) => published.startsWith(data.now.slice(0, 10))),
  ).toHaveLength(4);
});
