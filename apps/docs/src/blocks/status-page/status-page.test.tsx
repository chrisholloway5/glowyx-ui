// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type StatusNews, StatusPage } from "./status-page";
import * as data from "./status-page-data";
import { overallOf, shareBelow } from "./status-page-rules";
import { daysWith } from "./status-page-sample";

afterEach(cleanup);

const updatedAt = "2026-12-27T09:00:00Z";
/** What a page of one's own shows: the same as the sample, but its own. */
const own = { groups: data.groups, incidents: data.incidents, planned: data.planned };

/** The reader's clock goes on from there. */
const present = Date.now();

testSectionContract(StatusPage, {
  looks: [
    { updatedAt: present, now: present },
    { updatedAt: present - 720_000, now: present },
    { updatedAt: "yesterday", now: present },
  ],
  optional: { planned: [], incidents: [], subscribe: undefined, description: null },
  data,
  // A moment is written for the server's zone, and then for the reader's; how old the
  // figures are is told by the reader's clock.
  changing: "[data-slot=local-time], [data-slot=status-page-age]",
});

const service = (status: "up" | "degraded" | "down" | "maintenance" | "none") => ({
  id: status,
  name: status,
  status,
});
const of = (...statuses: Parameters<typeof service>[0][]) => [{ services: statuses.map(service) }];

describe("overallOf", () => {
  it.each([
    [["up", "up"], [], "up"],
    [["up", "degraded"], [], "degraded"],
    [["up", "down", "degraded"], [], "partial"],
    [["down", "down"], [], "down"],
    [["up", "maintenance"], [], "maintenance"],
    [["up", "none"], [], "none"],
    [[], [], "none"],
    [["up"], [{ status: "monitoring" }], "degraded"],
    [["up"], [{ status: "resolved" }], "up"],
    [["maintenance"], [{ status: "investigating" }], "degraded"],
    [["none"], [{ status: "investigating" }], "degraded"],
    [["up", "none", "maintenance"], [], "none"],
    [["none", "down"], [], "partial"],
  ] as const)("says %j with %j is %s", (statuses, incidents, status) => {
    expect(overallOf(of(...statuses), incidents).status).toBe(status);
  });

  it("doesn't take a state that it has never heard of for a good one", () => {
    for (const status of ["outage", "partial", "constructor", undefined]) {
      expect(overallOf(of("up", status as "up")).status).toBe("none");
    }
  });

  it("says that work is going on where the rows are well, and nothing milder than they are", () => {
    expect(overallOf(of("up"), [], {}, true).status).toBe("maintenance");
    expect(overallOf(of("up", "degraded"), [], {}, true).status).toBe("degraded");
    expect(overallOf(of("none"), [], {}, true).status).toBe("none");
  });

  it("takes the words of the page, and keeps its own for the rest", () => {
    expect(overallOf(of("up"), [], { up: "Alles gut" }).text).toBe("Alles gut");
    expect(overallOf(of("down"), [], { up: "Alles gut" }).text).toBe("Everything is down");
  });

  it("cuts a share off and never rounds it up", () => {
    expect(shareBelow(99.996)).toBe(99.99);
    expect(shareBelow(100)).toBe(100);
    expect(shareBelow(99.955)).toBe(99.95);
    expect(shareBelow(99.9)).toBe(99.9);
    expect(shareBelow(99.99999999)).toBe(99.99);
    expect(shareBelow(0.29)).toBe(0.29);
  });
});

describe("the sample", () => {
  const minutes = 90 * 1440;
  it("says shares that follow from its days, and has an incident for each bad day", () => {
    for (const { id, days, uptime } of data.groups.flatMap(({ services }) => services)) {
      const bad = days.filter(({ status }) => status === "down" || status === "degraded");
      const lost = bad.reduce((sum, { value }) => sum + (value ?? 0), 0);
      expect(shareBelow(100 - (100 * lost) / minutes), id).toBe(shareBelow(uptime ?? 0));
      for (const day of bad) {
        const known = data.incidents.some(
          ({ services, from }) => services.includes(id) && String(from).startsWith(day.id),
        );
        expect(known, `${id} on ${day.id}`).toBe(true);
      }
    }
  });
});

const band = () => document.querySelector("[data-slot=status-page-band]") as HTMLElement;

const allUp: data.StatusGroup[] = [
  { id: "g", label: "Shop", services: [{ id: "w", name: "Web", status: "up", days: daysWith() }] },
];

describe("the page", () => {
  it("says the answer from the rows, the shares cut off", () => {
    render(<StatusPage />);
    expect(screen.getByRole("status").textContent).toBe("Something is slow or faulty");
    expect(screen.getAllByText("Worked 99.96% of 90 days")).toHaveLength(2);
    expect(band().textContent).toContain("Updated Dec 27, 2026");
    expect(band().getAttribute("data-status")).toBe("degraded");
  });

  it("is complete in the HTML of a server, with days, incidents and planned work", () => {
    const html = renderToString(<StatusPage updatedAt={updatedAt} now={Date.parse(updatedAt)} />);
    for (const words of [
      "Something is slow or faulty",
      "Checkout takes longer than usual",
      "All receipts have gone out.",
      "We move the mail to a new home",
      "uptime-bar",
    ]) {
      expect(html).toContain(words);
    }
  });

  it("says no longer how it is once the figures are old, only what it last heard", () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse(updatedAt));
    render(<StatusPage updatedAt={updatedAt} incidents={[]} groups={allUp} />);
    expect(screen.getByRole("status").textContent).toBe("All systems work");
    act(() => vi.advanceTimersByTime(12 * 60_000));
    expect(band().getAttribute("data-status")).toBe("stale");
    expect(screen.getByRole("status").textContent).toBe("We don't know how it is right now");
    expect(band().textContent).toContain("Last heard 12 minutes ago: All systems work.");
    // The rows and the days are from then too.
    expect(document.querySelector("li .text-success")).toBeNull();
    expect(screen.queryByText("Today")).toBeNull();
    act(() => vi.advanceTimersByTime(3 * 3_600_000));
    expect(band().textContent).toContain("3 hours ago");
    act(() => vi.advanceTimersByTime(72 * 3_600_000));
    expect(band().textContent).toContain("3 days ago");
    vi.useRealTimers();
  });

  it("takes a moment that nobody can read for old, not for fresh", () => {
    render(<StatusPage updatedAt="yesterday" incidents={[]} groups={allUp} now={0} />);
    expect(band().getAttribute("data-status")).toBe("stale");
    expect(band().textContent).toContain("Nobody knows how old these figures are.");
    expect(band().textContent).not.toContain("Not set");
  });

  it("counts from when the news came where the server's clock is ahead", () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse(updatedAt));
    render(<StatusPage updatedAt={Date.parse(updatedAt) + 3_600_000} groups={allUp} />);
    act(() => vi.advanceTimersByTime(6 * 60_000));
    expect(band().textContent).toContain("Last heard 6 minutes ago");
    vi.useRealTimers();
  });

  it("draws a state it doesn't know as one without data", () => {
    render(
      <StatusPage
        groups={[
          {
            id: "g",
            label: "Shop",
            services: [
              { id: "a", name: "Web", status: "outage" as "up", days: [], uptime: Number.NaN },
            ],
          },
        ]}
        incidents={[
          { id: "i", title: "Odd", status: "postmortem", from: "?", services: [], updates: [] },
        ]}
      />,
    );
    expect(screen.getByText("Web").closest("li")?.textContent).toContain("No data");
    expect(document.body.textContent).not.toContain("NaN");
    expect(screen.getByText("postmortem")).toBeTruthy();
  });

  it("says as many days as there are, and until when an incident lasted", () => {
    const days = daysWith().slice(-10);
    render(
      <StatusPage
        groups={[
          {
            id: "g",
            label: "Shop",
            services: [{ id: "a", name: "New", status: "up", days, uptime: 100 }],
          },
        ]}
        incidents={data.incidents}
      />,
    );
    expect(screen.getByText("Worked 100% of 10 days")).toBeTruthy();
    expect(screen.queryByText("90 days ago")).toBeNull();
    const late = screen.getByText("Receipts came late").closest("li") as HTMLElement;
    expect(late.textContent).toMatch(/1:00–1:40\sPM/);
  });

  it("lends none of the sample's incidents and services to a page with its own", () => {
    render(<StatusPage groups={allUp} />);
    expect(screen.getByText("All systems work")).toBeTruthy();
    expect(screen.queryByText("Checkout takes longer than usual")).toBeNull();
    expect(screen.queryByText("We move the mail to a new home")).toBeNull();
    // Nobody said that there were none.
    expect(screen.queryByText(data.labels.noIncidents)).toBeNull();
    cleanup();
    // Before the first answer nobody knows anything.
    render(<StatusPage refresh={() => new Promise(() => {})} />);
    expect(screen.getByText(data.labels.overall.none)).toBeTruthy();
    expect(screen.queryByText("Web shop")).toBeNull();
    expect(screen.queryByText(data.labels.noIncidents)).toBeNull();
  });

  it("marks planned work that is going on, says so at the top, and drops what is over", () => {
    const work = (id: string, from: string, to: string) => ({
      id,
      title: id,
      from,
      to,
      services: [],
    });
    render(
      <StatusPage
        now={Date.parse(updatedAt)}
        groups={allUp}
        incidents={[]}
        planned={[
          work("Past", "2000-01-01T00:00:00Z", "2000-01-01T01:00:00Z"),
          work("Present", "2000-01-01T00:00:00Z", "2100-01-01T00:00:00Z"),
          work("Future", "2100-01-01T00:00:00Z", "2100-01-01T01:00:00Z"),
        ]}
      />,
    );
    expect(screen.queryByText("Past")).toBeNull();
    expect(screen.getByText("Present").closest("li")?.textContent).toContain("Going on now");
    expect(screen.getByText("Future").closest("li")?.textContent).not.toContain("Going on now");
    expect(screen.getByRole("status").textContent).toBe("Planned work is going on");
  });

  it("says what there is when nothing has gone wrong, and leaves out what it has none of", () => {
    render(<StatusPage incidents={[]} planned={[]} />);
    // Something is slow, though nobody has written about it yet.
    expect(screen.getByRole("status").textContent).toBe("Something is slow or faulty");
    expect(screen.getByText("No incident has been reported lately.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Planned work" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Tell me" })).toBeNull();
    cleanup();
    render(<StatusPage subscribe={<a href="/tell">By mail</a>} />);
    expect(screen.getByRole("heading", { name: "Tell me" })).toBeTruthy();
  });

  it("puts open incidents first, and folds the course of those that are over", () => {
    render(<StatusPage incidents={[...data.incidents].reverse()} />);
    const titles = screen.getAllByRole("heading", { level: 4 }).map((each) => each.textContent);
    expect(titles.indexOf("Checkout takes longer than usual")).toBeLessThan(
      titles.indexOf("Receipts came late"),
    );
    const details = document.querySelectorAll("details");
    expect(details).toHaveLength(2);
    expect(details[0]?.open).toBe(false);
    expect(details[0]?.querySelector("summary")?.textContent).toBe("Course in 1 step");
  });

  it("names a service that it doesn't know by its id", () => {
    render(
      <StatusPage
        planned={[{ id: "x", title: "Work", from: updatedAt, to: updatedAt, services: ["gone"] }]}
      />,
    );
    expect(screen.getByText("Affects gone")).toBeTruthy();
  });
});

describe("refresh", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse(updatedAt));
  });
  afterEach(() => vi.useRealTimers());

  const news = (status: "up" | "down", at = Date.now()): StatusNews => ({
    groups: [{ id: "g", label: "Shop", services: [{ id: "web", name: "Web", status, days: [] }] }],
    incidents: data.incidents.slice(1),
    updatedAt: at,
  });
  const minute = () => act(async () => vi.advanceTimersByTimeAsync(60_000));

  it("asks every minute, one at a time, and keeps an open row and the focus", async () => {
    let answer = (_: StatusNews) => {};
    const refresh = vi.fn(
      () =>
        new Promise<StatusNews>((resolve) => {
          answer = resolve;
        }),
    );
    render(<StatusPage {...own} updatedAt={updatedAt} refresh={refresh} />);
    const summary = document.querySelector("summary") as HTMLElement;
    fireEvent.click(summary);
    act(() => summary.focus());
    await minute();
    await act(async () => vi.advanceTimersByTimeAsync(20_000));
    expect(refresh).toHaveBeenCalledOnce();
    await act(async () => answer(news("up")));
    expect(screen.getByRole("status").textContent).toBe("All systems work");
    expect([...document.querySelectorAll("summary")]).toContain(summary);
    expect(document.activeElement).toBe(summary);
    expect(document.querySelector("details")?.open).toBe(true);
    await minute();
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("keeps the old figures when a question fails, and asks again", async () => {
    const refresh = vi.fn(() => Promise.reject(new Error("no")));
    render(<StatusPage {...own} updatedAt={updatedAt} refresh={refresh} />);
    await minute();
    await minute();
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("status").textContent).toBe("Something is slow or faulty");
  });

  it("asks again when an answer never comes, and takes nothing from it later", async () => {
    let answer = (_: StatusNews) => {};
    let signal: AbortSignal | undefined;
    const refresh = vi.fn(async (_: AbortSignal) => news("up"));
    refresh.mockImplementationOnce((given) => {
      signal = given;
      return new Promise((resolve) => {
        answer = resolve;
      });
    });
    render(<StatusPage {...own} updatedAt={updatedAt} refresh={refresh} />);
    await minute();
    await minute();
    expect(signal?.aborted).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(2);
    await act(async () => answer(news("down")));
    expect(screen.getByRole("status").textContent).toBe("All systems work");
  });

  it("says that it doesn't know when nothing has come since the page, even without a moment", async () => {
    render(<StatusPage groups={allUp} incidents={[]} refresh={() => new Promise(() => {})} />);
    expect(screen.getByRole("status").textContent).toBe("All systems work");
    for (let i = 0; i < 6; i++) await minute();
    expect(screen.getByRole("status").textContent).toBe("We don't know how it is right now");
    expect(band().textContent).toContain("Last heard 6 minutes ago");
  });

  it("keeps what it has when the answer is something else, or older", async () => {
    const answers = [
      { message: "Down" } as unknown as StatusNews,
      undefined as unknown as StatusNews,
      news("down", Date.now() + 1000),
      news("up", Date.now() - 1000),
    ];
    const refresh = async () => answers.shift() as StatusNews;
    render(<StatusPage {...own} updatedAt={updatedAt} refresh={refresh} />);
    await minute();
    await minute();
    expect(screen.getByRole("status").textContent).toBe("Something is slow or faulty");
    await minute();
    expect(screen.getByRole("status").textContent).toBe("Everything is down");
    await minute();
    expect(screen.getByRole("status").textContent).toBe("Everything is down");
  });

  it("asks at once in an old copy of the page, and when somebody comes back to it", async () => {
    const refresh = vi.fn(async () => news("up"));
    render(<StatusPage updatedAt={Date.now() - 3_600_000} refresh={refresh} />);
    await act(async () => {});
    expect(refresh).toHaveBeenCalledTimes(1);
    const seen = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await act(async () => vi.advanceTimersByTimeAsync(3_600_000));
    expect(refresh).toHaveBeenCalledTimes(1);
    seen.mockRestore();
    await act(async () => void document.dispatchEvent(new Event("visibilitychange")));
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("hands the focus on when its incident goes with newer figures", async () => {
    const refresh = async (): Promise<StatusNews> => ({ ...news("up"), incidents: [] });
    render(<StatusPage {...own} updatedAt={updatedAt} refresh={refresh} />);
    act(() => (document.querySelector("summary") as HTMLElement).focus());
    await minute();
    expect(document.querySelector("summary")).toBeNull();
    expect(document.activeElement?.textContent).toBe("Incidents");
  });

  it("lets newer props win, and drops an answer after it is gone", async () => {
    let signal: AbortSignal | undefined;
    const refresh = vi.fn(async (_: AbortSignal) => news("down"));
    const { rerender, unmount } = render(
      <StatusPage {...own} updatedAt={updatedAt} refresh={refresh} />,
    );
    await minute();
    expect(screen.getByRole("status").textContent).toBe("Everything is down");
    rerender(<StatusPage {...own} updatedAt={Date.now() + 1000} refresh={refresh} />);
    expect(screen.getByRole("status").textContent).toBe("Something is slow or faulty");
    refresh.mockImplementationOnce((given) => {
      signal = given;
      return new Promise(() => {});
    });
    await minute();
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
  });

  it("asks nothing while nobody looks", async () => {
    const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const refresh = vi.fn(async () => news("up"));
    render(<StatusPage refresh={refresh} />);
    await minute();
    expect(refresh).not.toHaveBeenCalled();
    hidden.mockRestore();
  });
});
