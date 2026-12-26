import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ShareBar, type ShareBarProps } from "./share-bar.js";

interface Row {
  kind: string;
  gb: number | null;
}
const rows: Row[] = [
  { kind: "Photos", gb: 96 },
  { kind: "Films", gb: 60 },
  { kind: "Mail", gb: 4 },
];
const bar = (props: Partial<ShareBarProps<Row>> = {}) => (
  <ShareBar
    data={rows}
    index="kind"
    series={{ key: "gb", label: "Size" }}
    format={{ style: "unit", unit: "gigabyte" }}
    label="Storage"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="share-bar-${name}"]`));
const widths = () =>
  [...slots("part"), ...slots("rest")].map((part) => Number(part.style.flexGrow));
const list = () => within(screen.getByRole("list")).getAllByRole("listitem");
const texts = () => list().map((item) => item.textContent);
const table = () =>
  screen.getAllByRole("row").map((row) => Array.from(row.children, (cell) => cell.textContent));

describe("ShareBar", () => {
  it("draws the parts by their share, and lists each with its number", () => {
    render(bar());
    expect(widths()).toEqual([60, 37.5, 2.5]);
    expect(texts()).toEqual(["Photos 96 GB, 60%", "Films 60 GB, 38%", "Mail 4 GB, 2%"]);
    expect(screen.getByRole("figure", { name: "Storage" })).toHaveAccessibleDescription(
      "Photos is the largest with 60%.",
    );
  });

  it("fills the bar with what is left of the total, and lists that too", () => {
    render(bar({ total: 256, restLabel: "Free space" }));
    const all = widths();
    expect(all).toHaveLength(4);
    expect(all.reduce((sum, width) => sum + width, 0)).toBeCloseTo(100, 1);
    expect(texts().at(-1)).toBe("Free space 96 GB, 37%");
  });

  it("says in words how much is over the total, and fills the bar", () => {
    const { rerender } = render(bar({ total: 148 }));
    expect(screen.getByText("12 GB over")).toBeVisible();
    expect(slots("rest")).toHaveLength(0);
    expect(slots("excess")).toHaveLength(1);
    expect(widths()).toEqual([60, 37.5, 2.5]);
    rerender(bar({ total: 148, overLabel: "Zu viel: {value}" }));
    expect(screen.getByText("Zu viel: 12 GB")).toBeVisible();
    // The noise of adding up is neither left nor over.
    rerender(
      bar({
        data: [
          { kind: "a", gb: 0.1 },
          { kind: "b", gb: 0.2 },
        ],
        total: 0.3,
      }),
    );
    expect(slots("excess")).toHaveLength(0);
    expect(slots("rest")).toHaveLength(0);
  });

  it("keeps a least width for a part that is next to nothing", () => {
    render(bar({ data: [...rows, { kind: "Notes", gb: 0.001 }] }));
    const [least] = slots("part").slice(-1);
    expect(least).toHaveClass("min-w-1");
    expect(texts().at(-1)).toBe("Notes 0.001 GB, <1%");
  });

  it("lists zero, missing and negative rows without drawing them", () => {
    render(
      bar({
        data: [
          { kind: "Photos", gb: 5 },
          { kind: "Films", gb: 0 },
          { kind: "Mail", gb: null },
          { kind: "Credit", gb: -2 },
        ],
      }),
    );
    expect(widths()).toEqual([100]);
    expect(texts()).toEqual([
      "Photos 5 GB, 100%",
      "Films 0 GB, 0%",
      "Mail No data",
      "Credit -2 GB",
    ]);
  });

  it("shows an empty track without rows, and a full rest without parts", () => {
    const { rerender } = render(bar({ data: [] }));
    expect(widths()).toEqual([100]);
    expect(screen.getByText("No data")).toBeVisible();
    expect(screen.queryByRole("list")).toBeNull();
    rerender(bar({ data: [], loading: true }));
    expect(screen.getByText("Loading")).toHaveClass("sr-only");
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
    rerender(bar({ data: [], total: 256 }));
    expect(texts()).toEqual(["Free 256 GB, 100%"]);
    rerender(bar({ data: [{ kind: "Mail", gb: null }], total: 0 }));
    expect(widths()).toEqual([100]);
    expect(texts()).toEqual(["Mail No data"]);
  });

  it("merges the smallest past the most, and keeps a single one's name", () => {
    render(bar({ maxSegments: 1, otherLabel: "The rest" }));
    expect(texts()).toEqual(["Photos 96 GB, 60%", "The rest 64 GB, 40%"]);
  });

  it("is a table with headers, on show or for screen readers alone", () => {
    const wanted = [
      ["kind", "Size", "Share"],
      ["Photos", "96 GB", "38%"],
      ["Films", "60 GB", "23%"],
      ["Mail", "4 GB", "2%"],
      ["Free", "96 GB", "37%"],
    ];
    const { rerender } = render(bar({ legend: "table", total: 256 }));
    expect(table()).toEqual(wanted);
    expect(screen.getByRole("table").parentElement).not.toHaveClass("sr-only");
    rerender(bar({ legend: "none", total: 256 }));
    expect(table()).toEqual(wanted);
    expect(screen.getByRole("table").parentElement).toHaveClass("sr-only");
  });

  it("has columns apart whose headers say the same, and rows of one height to press", () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      bar({ legend: "table", indexLabel: "Size", total: 256, shareLabel: "Size", value: null }),
    );
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    expect(screen.getByText("Free").parentElement).toHaveClass("min-h-6");
  });

  it("picks a part by its name, and by a press on it", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(bar({ onValueChange, total: 256 }));
    // What is left is no part.
    expect(screen.getAllByRole("button")).toHaveLength(3);
    await user.click(screen.getByRole("button", { name: "Films" }));
    expect(onValueChange).toHaveBeenLastCalledWith("Films");
    await user.unhover(screen.getByRole("button", { name: "Films" }));
    expect(screen.getByRole("button", { name: "Films" })).toHaveAttribute("aria-pressed", "true");
    expect(slots("part").map((part) => "dimmed" in part.dataset)).toEqual([true, false, true]);
    fireEvent.click(slots("part")[1] as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("leaves a held value to its holder, and picks nothing without a legend", () => {
    const { rerender } = render(bar({ value: "Mail" }));
    fireEvent.click(screen.getByRole("button", { name: "Films" }));
    expect(screen.getByRole("button", { name: "Mail" })).toHaveAttribute("aria-pressed", "true");
    rerender(bar({ value: "Gone" }));
    expect(slots("part").some((part) => "dimmed" in part.dataset)).toBe(false);
    rerender(bar({ value: "Mail", legend: "none" }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(slots("part").some((part) => "dimmed" in part.dataset)).toBe(false);
  });

  it("writes shares on the parts of a high bar only", () => {
    const { rerender } = render(bar({ labels: true, size: "lg" }));
    expect(slots("label").map((label) => label.textContent)).toEqual(["60%", "38%", "2%"]);
    rerender(bar({ labels: true }));
    expect(slots("label")).toHaveLength(0);
  });

  it("is drawn on the server, and has no faults for a screen reader", async () => {
    expect(renderToString(bar())).toContain("flex-grow:37.5");
    const { rerender } = render(bar({ total: 100, defaultValue: null }));
    await expectNoA11yViolations(document.body);
    rerender(bar({ legend: "table" }));
    await expectNoA11yViolations(document.body);
  });
});
