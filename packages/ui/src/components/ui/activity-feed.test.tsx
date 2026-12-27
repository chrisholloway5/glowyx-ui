import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { type ComponentProps, createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ActivityChange,
  ActivityFeed,
  type ActivityFeedProps,
  ActivityGroup,
  ActivityItem,
} from "./activity-feed.js";

const now = "2026-12-24T14:30:00Z";
const here = { locale: "en-GB", timeZone: "UTC" } as const;
const ana = { name: "Ana Silva", href: "/people/ana" };
const ben = { name: "Ben Okafor" };

type Items = NonNullable<ActivityFeedProps["items"]>;
type One = Items[number];

const one = (id: string, time: string, entry: Partial<One> = {}): One => ({
  id,
  actor: ana,
  action: "changed",
  target: { label: `${id}.md`, href: `/files/${id}`, plural: "files" },
  time: `2026-12-24T${time}:00Z`,
  ...entry,
});

/** The link of somebody's router. */
const RouterLink = ({ to, ...props }: ComponentProps<"a"> & { to: string }) => (
  <a href={`/en${to}`} data-router="" {...props} />
);

const draw = (props: ActivityFeedProps) => render(<ActivityFeed {...here} {...props} />);

/** What a screen reader says of an element. */
function read(element: Element | null | undefined): string {
  const copy = element?.cloneNode(true) as Element | undefined;
  for (const hidden of copy?.querySelectorAll("[aria-hidden=true]") ?? []) hidden.remove();
  return copy?.textContent?.replace(/\s+/g, " ").trim() ?? "";
}
const rows = () => [...document.querySelectorAll("[data-slot=activity-item]")];
const words = () => rows().map(read);
const headings = () =>
  screen
    .queryAllByRole("heading")
    .map(
      (heading) =>
        (heading.querySelector("[data-slot=day-heading-day]") ?? heading).textContent ?? "",
    );

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(now), toFake: ["Date", "setTimeout", "clearTimeout"] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("a sentence", () => {
  it("says who did what to what and when", () => {
    draw({
      items: [
        one("plan", "14:25"),
        one("budget", "09:02", { actor: ben, action: "opened" }),
        one("notes", "09:00", { action: "signed in", target: undefined }),
      ],
    });
    expect(words()).toEqual([
      "Ana Silva changed plan.md, 5 minutes ago, 14:25",
      "Ben Okafor opened budget.md, 5 hours ago, 09:02",
      "Ana Silva signed in, 5 hours ago, 09:00",
    ]);
  });

  it("reads System for what nobody did, and keeps the name of somebody who is gone", () => {
    draw({
      items: [
        one("a", "14:20", { actor: null, action: "archived" }),
        one("b", "14:10", { actor: undefined, action: "closed" }),
        one("c", "14:00", { actor: { name: "Dana Whitlock" }, action: "removed" }),
      ],
    });
    expect(words().map((text) => text.split(",")[0])).toEqual([
      "System archived a.md",
      "System closed b.md",
      "Dana Whitlock removed c.md",
    ]);
    expect(screen.queryByRole("link", { name: "Dana Whitlock" })).toBeNull();
  });

  it("puts the person and the target where a text says", () => {
    draw({
      items: [
        one("Rechnung", "14:20", { action: "{actor} hat {target} bezahlt" }),
        one("Invoice", "14:10", { action: "{target} was paid" }),
        one("x", "14:00", { action: "{actor} came by" }),
      ],
    });
    expect(words().map((text) => text.split(",")[0])).toEqual([
      "Ana Silva hat Rechnung.md bezahlt",
      "Invoice.md was paid",
      "Ana Silva came by",
    ]);
  });

  it("links to what has an address, through a router, and never to a script", () => {
    draw({
      items: [
        one("plan", "14:25"),
        one("evil", "14:00", {
          action: "opened",
          target: { label: "Prize", href: "javascript:alert(1)" },
        }),
      ],
      renderLink: ({ href }) => <RouterLink to={href} />,
    });
    const link = screen.getByRole("link", { name: "plan.md" });
    expect(link).toHaveAttribute("href", "/en/files/plan");
    expect(link).toHaveAttribute("data-router");
    expect(link).toHaveClass("hover:underline");
    expect(screen.getByText("Prize").closest("a")).toBeNull();
  });

  it("shows the picture's initials, an icon in their place, and hides both from screen readers", () => {
    draw({
      items: [
        one("a", "14:20"),
        one("b", "13:00", { icon: <svg data-testid="icon" />, tone: "success" }),
        one("c", "12:00", { actor: null }),
      ],
    });
    const markers = rows().map((row) => row.querySelector("[data-slot=timeline-marker]"));
    expect(markers.map((marker) => marker?.getAttribute("aria-hidden"))).toEqual([
      "true",
      "true",
      "true",
    ]);
    expect(markers[0]).toHaveTextContent("AS");
    expect(markers[1]).toContainElement(screen.getByTestId("icon"));
    expect(markers[1]).not.toHaveTextContent("AS");
    expect(markers[2]?.querySelector("[data-slot=timeline-dot]")).not.toBeNull();
  });

  it("marks the language of a name and keeps names in their own direction", () => {
    draw({ items: [one("a", "14:20", { actor: { name: "ليلى حداد", lang: "ar" } })] });
    const name = screen.getByText("ليلى حداد");
    expect(name.tagName).toBe("BDI");
    expect(name.closest("[lang]")).toHaveAttribute("lang", "ar");
  });
});

describe("a run", () => {
  const files = ["14:20", "14:18", "14:12", "14:10", "14:06", "14:01"].map((time, at) =>
    one(`f${at + 1}`, time),
  );

  it("is one line that opens to all it stands for, and folds again", () => {
    draw({ items: files });
    expect(words()).toEqual(["Ana Silva changed 6 files, 10 minutes ago, 14:20"]);
    const button = screen.getByRole("button", { name: "6 files" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const list = document.querySelector("[data-slot=activity-run]") as HTMLElement;
    expect(within(list).getAllByRole("listitem").map(read)).toEqual([
      "f1.md, 10 minutes ago, 14:20",
      "f2.md, 12 minutes ago, 14:18",
      "f3.md, 18 minutes ago, 14:12",
      "f4.md, 20 minutes ago, 14:10",
      "f5.md, 24 minutes ago, 14:06",
      "f6.md, 29 minutes ago, 14:01",
    ]);
    expect(within(list).getByRole("link", { name: "f3.md" })).toHaveAttribute("href", "/files/f3");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("names two targets, and counts the same one", () => {
    const { rerender } = draw({ items: files.slice(0, 2) });
    expect(words()[0]).toContain("Ana Silva changed f1.md and f2.md, 10 minutes ago");
    expect(screen.queryByRole("button")).toBeNull();

    const again = [one("a", "14:20"), one("b", "14:19"), one("c", "14:18")].map((item) => ({
      ...item,
      target: { label: "Budget" },
    }));
    rerender(<ActivityFeed {...here} items={again} />);
    expect(words()[0]).toContain("Ana Silva changed Budget, 3 times, 10 minutes ago");
    expect(screen.getByRole("button", { name: "3 times" })).toBeInTheDocument();

    rerender(
      <ActivityFeed
        {...here}
        items={again.map((item, at) => ({
          ...item,
          target: { label: at === 1 ? "Forecast" : "Budget" },
        }))}
      />,
    );
    expect(words()[0]).toContain("Ana Silva changed Budget and Forecast, 3 times, 10 minutes ago");

    rerender(
      <ActivityFeed
        {...here}
        items={again.map(({ target: _, ...item }) => ({ ...item, action: "signed in" }))}
      />,
    );
    expect(words()[0]).toContain("Ana Silva signed in, 3 times, 10 minutes ago");
    fireEvent.click(screen.getByRole("button"));
    expect(read(document.querySelector("[data-slot=activity-run] li"))).toBe(
      "Ana Silva signed in, 10 minutes ago, 14:20",
    );
  });

  it("finds a word for several: their own, a function's, or items", () => {
    const three = (plurals: One["target"][]) =>
      plurals.map((target, at) => ({ ...one(`p${at}`, `14:2${at}`), target }));
    const { rerender } = draw({
      items: three([
        { label: "a", plural: (count) => `${count === 3 ? "drei" : "viele"} Dateien` },
        { label: "b", plural: (count) => `${count === 3 ? "drei" : "viele"} Dateien` },
        { label: "c", plural: (count) => `${count === 3 ? "drei" : "viele"} Dateien` },
      ]),
      labels: { several: (_, plural) => plural ?? "" },
    });
    expect(screen.getByRole("button", { name: "drei Dateien" })).toBeInTheDocument();
    rerender(
      <ActivityFeed
        {...here}
        items={three([
          { label: "a", plural: "files" },
          { label: "b", plural: "folders" },
          { label: "c" },
        ])}
      />,
    );
    expect(screen.getByRole("button", { name: "3 items" })).toBeInTheDocument();
  });

  it("still opens where a sentence of its own leaves the targets out", () => {
    draw({ items: files.map((item) => ({ ...item, action: "{actor} worked on the site" })) });
    expect(words()[0]).toContain("Ana Silva worked on the site, 6 times, 10 minutes ago");
  });
});

describe("days and times", () => {
  const evening = [
    one("a", "", { time: "2026-12-24T02:00:00Z" }),
    one("b", "", { time: "2026-12-23T20:00:00Z" }),
  ];

  it("has a list for each day, under a heading of the level it is told", () => {
    draw({ items: evening, headingLevel: 2 });
    expect(headings()).toEqual(["Today", "Yesterday"]);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
    expect(screen.getAllByRole("list")).toHaveLength(2);
    expect(words()).toEqual([
      "Ana Silva changed a.md, 12 hours ago, 02:00",
      // The heading says the day.
      "Ana Silva changed b.md, 20:00",
    ]);
  });

  it("follows the time zone", () => {
    draw({ items: evening, timeZone: "America/New_York" });
    // There it is 23 December, 21:00 and 15:00. Now it is the 24th at 9:30.
    expect(headings()).toEqual(["Yesterday"]);
    expect(words()).toEqual(["Ana Silva changed a.md, 21:00", "Ana Silva changed b.md, 15:00"]);
  });

  it("without days it is one list, and says the day with the time", () => {
    draw({
      items: [...evening, one("c", "", { time: "2026-11-02T08:15:00Z" })],
      group: "none",
      merge: false,
    });
    expect(headings()).toEqual([]);
    expect(words()).toEqual([
      "Ana Silva changed a.md, 12 hours ago, 02:00",
      "Ana Silva changed b.md, yesterday, 20:00",
      "Ana Silva changed c.md, 2 Nov 2026, 08:15",
    ]);
  });

  it("writes the time of day alone when it is told to", () => {
    const { rerender } = draw({ items: evening, relative: false });
    expect(words()).toEqual(["Ana Silva changed a.md, 02:00", "Ana Silva changed b.md, 20:00"]);
    rerender(<ActivityFeed {...here} items={evening} relative={false} group="none" />);
    expect(words()[0]).toMatch(/^Ana Silva changed a\.md, 24 Dec 2026, 02:00$/);
  });

  it("has the whole date for machines and in a title", () => {
    draw({ items: evening });
    const [today, yesterday] = document.querySelectorAll("time");
    expect(today).toHaveAttribute("datetime", "2026-12-24T02:00:00.000Z");
    expect(today?.title).toMatch(/^Thursday,? 24 December 2026 at 02:00$/);
    expect(yesterday).toHaveAttribute("datetime", "2026-12-23T20:00:00.000Z");
    expect(yesterday?.title).toMatch(/^Wednesday,? 23 December 2026 at 20:00$/);
  });

  it("leaves out the time of a day that hasn't got one", () => {
    draw({ items: [one("a", "", { time: "2026-12-24" }), one("b", "", { time: "2026-12-22" })] });
    expect(words()).toEqual(["Ana Silva changed a.md", "Ana Silva changed b.md"]);
    expect(document.querySelector("time")).toBeNull();
  });

  it("moves on by itself", () => {
    draw({ items: [one("a", "14:29")] });
    expect(words()[0]).toContain("1 minute ago");
    act(() => vi.advanceTimersByTime(60_000));
    expect(words()[0]).toContain("2 minutes ago");
  });

  it("hydrates without a mismatch, from dates to words, and has the words at once with now", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.createElement("div");
    document.body.append(box);
    const page = <ActivityFeed {...here} items={evening} />;
    box.innerHTML = renderToString(page);
    expect(headings()).toEqual(["24 December 2026", "23 December 2026"]);
    expect(words()[0]).toBe("Ana Silva changed a.md, 02:00");
    const root = await act(async () => hydrateRoot(box, page));
    expect(headings()).toEqual(["Today", "Yesterday"]);
    expect(words()[0]).toBe("Ana Silva changed a.md, 12 hours ago, 02:00");
    await act(async () => root.unmount());

    const known = <ActivityFeed {...here} now={now} items={evening} />;
    box.innerHTML = renderToString(known);
    expect(headings()).toEqual(["Today", "Yesterday"]);
    expect(words()[0]).toBe("Ana Silva changed a.md, 12 hours ago, 02:00");
    const again = await act(async () => hydrateRoot(box, known));
    expect(error).not.toHaveBeenCalled();
    await act(async () => again.unmount());
    box.remove();
    error.mockRestore();
  });
});

describe("changes", () => {
  const change = (props: Parameters<typeof ActivityChange>[0]) => {
    const { container, unmount } = render(<ActivityChange {...props} />);
    const text = read(container.firstElementChild);
    unmount();
    return text;
  };

  it("reads as the old value to the new one", () => {
    expect(change({ field: "Status", from: "Draft", to: "Paid" })).toBe("Status: Draft to Paid");
    expect(change({ field: "Status", to: "Paid" })).toBe("Status: Paid");
    expect(change({ field: "Owner", from: "Ben Okafor", to: null })).toBe(
      "Owner: Ben Okafor removed",
    );
    expect(change({ field: "Cover" })).toBe("Cover");
    expect(change({ field: "Seats", from: 0, to: 4 })).toBe("Seats: 0 to 4");
    expect(
      change({
        field: "Statut",
        from: "Brouillon",
        to: "Payé",
        labels: { field: (field) => `${field} :`, to: "à" },
      }),
    ).toBe("Statut : Brouillon à Payé");
  });

  it("marks them as deleted and inserted, and never makes HTML of a text", () => {
    render(<ActivityChange field="Name" from="<b>Old</b>" to="<img src=x>" />);
    expect(document.querySelector("del")).toHaveTextContent("<b>Old</b>");
    expect(document.querySelector("ins")).toHaveTextContent("<img src=x>");
    expect(document.querySelector("img, b")).toBeNull();
  });

  it("folds long values, and names each button after its value", () => {
    const text = "All of the terms that were agreed on. ".repeat(6);
    render(<ActivityChange field="Terms" from={text} to={`${text}And one more.`} />);
    expect(document.querySelectorAll("[data-slot=show-more]")).toHaveLength(2);
    // jsdom has no layout, so no button is needed there. Their names are ready.
    const hidden = [...document.querySelectorAll("[data-slot=show-more-hidden-label]")];
    for (const label of hidden) expect(label.textContent).toMatch(/^of Terms (before|after)/);
  });

  it("stands in a list below the sentence, in the words of the feed", () => {
    draw({
      items: [
        one("invoice", "14:20", {
          changes: [
            { field: "Status", from: "Draft", to: "Paid" },
            { field: "Due", from: "24 Dec" },
          ],
        }),
      ],
      labels: { to: "bis", removed: "entfernt" },
    });
    const list = document.querySelector("[data-slot=activity-changes]") as HTMLElement;
    expect(within(list).getAllByRole("listitem").map(read)).toEqual([
      "Status: Draft bis Paid",
      "Due: 24 Dec entfernt",
    ]);
  });
});

describe("the feed", () => {
  it("is a group with a name, its own props and a ref", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <ActivityFeed
        {...here}
        ref={ref}
        id="history"
        className="max-w-md"
        items={[
          one("a", "14:20", { changes: [{ field: "Status", from: "Draft", to: "Paid" }] }),
          one("b", "14:00", { detail: <p>Looks good.</p> }),
        ]}
      />,
    );
    const feed = screen.getByRole("group", { name: "Activity" });
    expect(ref.current).toBe(feed);
    expect(feed).toHaveAttribute("id", "history");
    expect(feed).toHaveClass("max-w-md");
    expect(feed).toHaveTextContent("Looks good.");
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("shows that the first entries are on their way, and that there are none", () => {
    const { rerender } = draw({ items: [], loading: true });
    expect(document.querySelectorAll("[data-slot=activity-feed-skeleton]")).toHaveLength(3);
    expect(read(screen.getByRole("group"))).toBe("Loading");
    rerender(<ActivityFeed {...here} items={[]} />);
    expect(read(screen.getByRole("group"))).toBe("No activity yet");
    rerender(<ActivityFeed {...here} items={[]} empty={<p>Quiet here.</p>} />);
    expect(read(screen.getByRole("group"))).toBe("Quiet here.");
    rerender(<ActivityFeed {...here} />);
    expect(read(screen.getByRole("group"))).toBe("No activity yet");
  });

  it("loads more behind the others", async () => {
    vi.useRealTimers();
    const onLoadMore = vi.fn(async () => {});
    const { rerender } = draw({ items: [one("a", "14:20")], hasMore: true, onLoadMore });
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    await waitFor(() => expect(onLoadMore).toHaveBeenCalledOnce());
    rerender(
      <ActivityFeed
        {...here}
        items={[one("a", "14:20"), one("b", "11:00")]}
        hasMore={false}
        onLoadMore={onLoadMore}
      />,
    );
    expect(await screen.findByText("That's everything")).toBeInTheDocument();
    // What comes in below doesn't fade in.
    expect(rows().map((row) => row.className.includes("starting:"))).toEqual([false, false]);
  });

  it("fades in what comes in above, and only that", () => {
    const old = one("a", "14:00");
    const { rerender } = draw({ items: [old] });
    expect(rows()[0]?.className).not.toContain("starting:");
    rerender(<ActivityFeed {...here} items={[one("b", "14:25", { actor: ben }), old]} />);
    expect(rows().map((row) => row.className.includes("starting:"))).toEqual([true, false]);
    // Another list, such as that of a filter, is there at once.
    rerender(<ActivityFeed {...here} items={[one("x", "14:25"), one("y", "13:00")]} />);
    expect(rows().map((row) => row.className.includes("starting:"))).toEqual([false, false]);
  });

  it("draws a thousand entries once: a new one above them is the only one drawn", () => {
    const many = Array.from({ length: 1000 }, (_, at) =>
      one(`m${at}`, "", {
        time: Date.parse(now) - (at + 1) * 3_600_000,
        target: { label: `File ${at}`, href: `/files/${at}` },
        actor: ben,
      }),
    );
    const renderLink = vi.fn(({ href }: { href: string }) => <RouterLink to={href} />);
    const { rerender } = draw({ items: many, renderLink });
    expect(renderLink).toHaveBeenCalledTimes(1000);
    renderLink.mockClear();
    const next = [one("new", "14:30", { actor: ben }), ...many];
    rerender(<ActivityFeed {...here} items={next} renderLink={renderLink} />);
    expect(renderLink).toHaveBeenCalledTimes(1);
    renderLink.mockClear();
    rerender(<ActivityFeed {...here} items={next} renderLink={renderLink} loading />);
    expect(renderLink).not.toHaveBeenCalled();
  });

  it("takes groups and items of one's own", () => {
    const { rerender } = render(
      <ActivityFeed {...here} label="History" size="sm" variant="plain">
        <ActivityGroup date="2026-12-24">
          <ActivityItem actor={ana} action="signed" target={{ label: "Lease" }} time={now} />
        </ActivityGroup>
        <ActivityGroup date={null}>
          <ActivityItem action="imported" target={{ label: "3 contracts" }} />
        </ActivityGroup>
      </ActivityFeed>,
    );
    expect(headings()).toEqual(["Today", "No date"]);
    expect(words()).toEqual(["Ana Silva signed Lease, now, 14:30", "System imported 3 contracts"]);
    rerender(
      <ActivityFeed {...here} group="none">
        <ActivityItem action="imported" target={{ label: "3 contracts" }} />
      </ActivityFeed>,
    );
    expect(headings()).toEqual([]);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});
