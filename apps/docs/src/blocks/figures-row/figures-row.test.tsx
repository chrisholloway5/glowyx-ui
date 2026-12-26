// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FiguresRow } from "./figures-row";
import * as data from "./figures-row-data";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const { figures } = data;
const [finished, income, time, reopened] = figures as [
  data.Figure,
  data.Figure,
  data.Figure,
  data.Figure,
];

testSectionContract(FiguresRow, {
  looks: [
    { look: "joined" },
    { look: "plain", main: "income" },
    { loading: true },
    { figures: [{ ...finished, status: "error" }, income, time], onRetry: () => {} },
  ],
  optional: { comparison: null },
  data,
});

/** What a screen reader gets of each tile: its name, and what stands in it. */
const tiles = () =>
  screen.getAllByRole("listitem").map((item) => {
    const copy = within(item).getByRole("group").cloneNode(true) as HTMLElement;
    for (const drawn of copy.querySelectorAll("[aria-hidden=true]")) drawn.remove();
    return Array.from(copy.querySelectorAll("p, [data-slot=stat-value]"), (one) =>
      one.textContent?.trim(),
    )
      .filter(Boolean)
      .join(", ");
  });

it("reads each as its name, its figure and its change, and says which is good", () => {
  render(<FiguresRow />);
  expect(tiles()).toEqual([
    "Jobs finished, 142, Up 8.4%, better",
    "Income, €18,460, Up 9.1%, better",
    "Average time to finish, 2.6 days, Down 16.1%, better",
    "Jobs reopened, 3.1%, Down 0.4 points, better",
  ]);
  expect(screen.getByRole("group", { name: "Income" })).toBeTruthy();
});

it("takes a fall for good where less is better, and a rise for bad", () => {
  render(
    <FiguresRow
      figures={[
        { ...time, before: 2 },
        { ...income, before: 20000 },
        { ...finished, better: "neither" },
      ]}
    />,
  );
  expect(tiles()).toEqual([
    "Average time to finish, 2.6 days, Up 30%, worse",
    "Income, €18,460, Down 7.7%, worse",
    "Jobs finished, 142, Up 8.4%",
  ]);
  // To the eye too, as an arrow down looks like bad news.
  const [first, second] = screen.getAllByRole("listitem") as [HTMLElement, HTMLElement];
  expect(first.querySelector("p [aria-hidden=true]")?.textContent).toBe("30%, worse");
  expect(second.querySelector("p [aria-hidden=true]")?.textContent).toBe("7.7%");
});

it("says New for a first month, and never a percentage", () => {
  render(<FiguresRow figures={[{ ...finished, before: 0 }, { ...income, before: null }, time]} />);
  expect(tiles().slice(0, 2)).toEqual(["Jobs finished, 142, New", "Income, €18,460"]);
  expect(document.body.textContent).not.toMatch(/Infinity|NaN/);
});

it("says that nothing has changed where the change would be written as 0", () => {
  render(<FiguresRow figures={[{ ...reopened, before: 0.0311 }, income, time]} />);
  expect(tiles()[0]).toBe("Jobs reopened, 3.1%, No change");
});

it("shows a dash for what nobody knows, and says so", () => {
  render(<FiguresRow figures={[{ ...finished, value: null }, income, time]} />);
  expect(tiles()[0]).toBe("Jobs finished, No figure");
});

it("puts the main figure first", () => {
  render(<FiguresRow main="income" />);
  expect(tiles().map((one) => one.split(",")[0])).toEqual([
    "Income",
    "Jobs finished",
    "Average time to finish",
    "Jobs reopened",
  ]);
});

it("leaves the others standing when one has failed, and loads that one again", async () => {
  const onRetry = vi.fn(() => new Promise<void>(() => {}));
  const some = (status?: "error") => [finished, { ...income, status }, time, reopened];
  const { rerender } = render(<FiguresRow figures={some("error")} onRetry={onRetry} />);
  expect(tiles()).toEqual([
    "Jobs finished, 142, Up 8.4%, better",
    "Income, Could not be loaded",
    "Average time to finish, 2.6 days, Down 16.1%, better",
    "Jobs reopened, 3.1%, Down 0.4 points, better",
  ]);
  const retry = screen.getByRole("button", { name: "Try again to load Income" });
  retry.focus();
  await act(async () => fireEvent.click(retry));
  expect(onRetry).toHaveBeenCalledExactlyOnceWith("income");
  // It stands while it is loaded again, and then the tile has the focus and not the top of the page.
  expect(screen.getByRole("button", { name: "Try again to load Income" })).toBe(retry);
  rerender(<FiguresRow figures={some()} onRetry={onRetry} />);
  expect(tiles()[1]).toBe("Income, €18,460, Up 9.1%, better");
  expect(document.activeElement).toBe(screen.getByRole("group", { name: "Income" }));
});

it("keeps the figures while they are loaded again, and none that failed then", () => {
  const some = (status?: "loading" | "error") => [finished, { ...income, status }, time];
  const { rerender } = render(<FiguresRow figures={some()} />);
  rerender(<FiguresRow figures={some("loading")} />);
  expect(tiles()[1]).toBe("Income, €18,460, Up 9.1%, better");
  rerender(<FiguresRow figures={some("error")} />);
  expect(tiles()[1]).toBe("Income, Could not be loaded");
});

it("has no button for a failed one that nobody can load again", () => {
  render(<FiguresRow figures={[{ ...finished, status: "error" }, income, time]} />);
  expect(screen.queryByRole("button")).toBeNull();
});

it("keeps the names while they load, and says once that they are there", async () => {
  vi.useFakeTimers();
  const { rerender } = render(<FiguresRow loading />);
  await act(async () => vi.advanceTimersByTime(1000));
  expect(tiles().map((one) => one.split(",")[0])).toEqual(figures.map(({ name }) => name));
  expect(document.body.textContent).not.toContain("142");
  rerender(<FiguresRow />);
  await act(async () => vi.advanceTimersByTime(1500));
  expect(tiles()[0]).toBe("Jobs finished, 142, Up 8.4%, better");
  const said = Array.from(
    document.querySelectorAll("[data-slot=announcer]"),
    (one) => one.textContent,
  );
  expect(said.filter(Boolean)).toEqual(["Figures loaded"]);
});

it("is one stop for the Tab key in each tile, a link or a button", () => {
  const { container, rerender } = render(<FiguresRow />);
  expect(screen.getAllByRole("link")).toHaveLength(4);
  expect(container.querySelectorAll("a, button, [tabindex]")).toHaveLength(4);
  const onOpen = vi.fn();
  rerender(<FiguresRow onOpen={onOpen} />);
  fireEvent.click(screen.getByRole("button", { name: "Income" }));
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("income");
  expect(container.querySelectorAll("a, button, [tabindex]")).toHaveLength(4);
});

it("names its list where it has no title", () => {
  render(<FiguresRow title={null} />);
  expect(screen.getByRole("list", { name: "Figures" })).toBeTruthy();
  expect(screen.queryByRole("region")).toBeNull();
});
