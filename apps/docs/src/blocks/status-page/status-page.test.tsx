// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type StatusNews, StatusPage } from "./status-page";
import * as data from "./status-page-data";
import { overallOf, shareBelow } from "./status-page-rules";

afterEach(cleanup);

const updatedAt = "2026-12-27T09:00:00Z";

testSectionContract(StatusPage, {
  looks: [
    { updatedAt, now: Date.parse(updatedAt) },
    { updatedAt, now: Date.parse(updatedAt) + 720_000 },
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
    [["maintenance"], [{ status: "investigating" }], "maintenance"],
  ] as const)("says %j with %j is %s", (statuses, incidents, status) => {
    expect(overallOf(of(...statuses), incidents).status).toBe(status);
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
  });
});

const band = () => document.querySelector("[data-slot=status-page-band]") as HTMLElement;

describe("the page", () => {
  it("says the answer from the rows, the shares cut off", () => {
    render(<StatusPage />);
    expect(screen.getByRole("status").textContent).toBe("Something is slow or faulty");
    expect(screen.getByText("99.99% of the time working")).toBeTruthy();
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

  it("turns grey and says when it last heard, after the time it is given", () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse(updatedAt));
    render(<StatusPage updatedAt={updatedAt} />);
    expect(band().getAttribute("data-status")).toBe("degraded");
    act(() => vi.advanceTimersByTime(12 * 60_000));
    expect(band().getAttribute("data-status")).toBe("stale");
    expect(band().textContent).toContain("Last heard 12 minutes ago.");
    act(() => vi.advanceTimersByTime(3 * 3_600_000));
    expect(band().textContent).toContain("3 hours ago");
    act(() => vi.advanceTimersByTime(72 * 3_600_000));
    expect(band().textContent).toContain("3 days ago");
    expect(screen.getByRole("status").textContent).toBe("Something is slow or faulty");
    vi.useRealTimers();
  });

  it("says what there is when nothing has gone wrong, and leaves out what it has none of", () => {
    render(<StatusPage incidents={[]} planned={[]} />);
    expect(screen.getByText("Nothing has gone wrong lately.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Planned work" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Tell me" })).toBeNull();
    cleanup();
    render(<StatusPage subscribe={<a href="/tell">By mail</a>} />);
    expect(screen.getByRole("heading", { name: "Tell me" })).toBeTruthy();
  });

  it("puts open incidents first, and folds the course of those that are over", () => {
    render(<StatusPage incidents={[...data.incidents].reverse()} />);
    const titles = screen.getAllByRole("heading", { level: 3 }).map((each) => each.textContent);
    expect(titles.indexOf("Checkout takes longer than usual")).toBeLessThan(
      titles.indexOf("Receipts came late"),
    );
    const details = document.querySelectorAll("details");
    expect(details).toHaveLength(1);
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
    render(<StatusPage updatedAt={updatedAt} refresh={refresh} />);
    const summary = document.querySelector("summary") as HTMLElement;
    fireEvent.click(summary);
    act(() => summary.focus());
    await minute();
    await minute();
    expect(refresh).toHaveBeenCalledOnce();
    await act(async () => answer(news("up")));
    expect(screen.getByRole("status").textContent).toBe("All systems work");
    expect(document.querySelector("summary")).toBe(summary);
    expect(document.activeElement).toBe(summary);
    expect(document.querySelector("details")?.open).toBe(true);
    await minute();
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("keeps the old figures when a question fails, and asks again", async () => {
    const refresh = vi.fn(() => Promise.reject(new Error("no")));
    render(<StatusPage updatedAt={updatedAt} refresh={refresh} />);
    await minute();
    await minute();
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("status").textContent).toBe("Something is slow or faulty");
  });

  it("lets newer props win, and drops an answer after it is gone", async () => {
    let signal: AbortSignal | undefined;
    const refresh = async (given: AbortSignal) => {
      signal = given;
      return news("down");
    };
    const { rerender, unmount } = render(<StatusPage updatedAt={updatedAt} refresh={refresh} />);
    await minute();
    expect(screen.getByRole("status").textContent).toBe("Everything is down");
    rerender(<StatusPage updatedAt={Date.now() + 1000} refresh={refresh} />);
    expect(screen.getByRole("status").textContent).toBe("Something is slow or faulty");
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
