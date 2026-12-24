import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CalendarHeatmap, type CalendarHeatmapProps } from "./calendar-heatmap.js";

const data = [
  { date: "2026-03-29", value: 3 },
  { date: "2026-03-27", value: 1 },
  { date: "2026-03-28", value: null },
  { date: "2026-04-02", value: 9 },
  { date: "2026-04-01", value: 0 },
];
const chart = (props: Partial<CalendarHeatmapProps> = {}) => (
  <CalendarHeatmap
    data={data}
    valueLabel={{ one: "{value} commit", other: "{value} commits" }}
    label="Commits"
    locale="en-GB"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="calendar-heatmap-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Commits" });
const said = () => slider().getAttribute("aria-valuetext");
const table = () =>
  within(screen.getByRole("table", { name: "Commits" }))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("CalendarHeatmap", () => {
  it("draws a cell for each day, and tells nothing, missing and zero apart", () => {
    render(chart());
    const days = slots("day");
    expect(days.map(({ dataset }) => dataset.date)).toEqual([
      "2026-03-27",
      "2026-03-28",
      "2026-03-29",
      "2026-03-30",
      "2026-03-31",
      "2026-04-01",
      "2026-04-02",
    ]);
    expect(days[1]).toHaveAttribute("data-missing");
    expect(days[3]).toHaveClass("bg-muted");
    expect(days[5]).not.toHaveClass("bg-muted");
    expect(days[5]).not.toHaveAttribute("data-missing");
  });

  it("draws and names the same days in every time zone", () => {
    const pictures = ["Pacific/Kiritimati", "America/Los_Angeles", "UTC"].map((zone) => {
      vi.stubEnv("TZ", zone);
      return renderToString(chart({ table: "days" })).replace(/id="[^"]*"|="_[^"]*"/g, "");
    });
    expect(pictures[0]).toContain("29 March 2026");
    expect(new Set(pictures).size).toBe(1);
  });

  it("begins at the latest day and says it in full", () => {
    render(chart());
    expect(said()).toBe("Thursday, 2 April 2026: 9 commits");
  });

  it("follows the picture by the keys", async () => {
    render(chart());
    await userEvent.tab();
    await userEvent.keyboard("{ArrowUp}");
    expect(said()).toBe("Wednesday, 1 April 2026: 0 commits");
    await userEvent.keyboard("{ArrowUp}");
    expect(said()).toBe("Tuesday, 31 March 2026: Nothing");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(said()).toBe("Monday, 30 March 2026: Nothing");
    await userEvent.keyboard("{PageUp}");
    expect(said()).toBe("Sunday, 29 March 2026: 3 commits");
    await userEvent.keyboard("{ArrowUp}");
    expect(said()).toBe("Saturday, 28 March 2026: No data");
  });

  it("goes the other way in a right-to-left page", async () => {
    render(<div style={{ direction: "rtl" }}>{chart({ from: "2026-03-01" })}</div>);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(said()).toBe("Thursday, 26 March 2026: Nothing");
  });

  it("begins its weeks where the language does, or where it is told to", () => {
    // 27 March 2026 is a Friday.
    const start = () => slots("day")[0]?.style.gridRowStart;
    const { rerender } = render(chart());
    expect(start()).toBe("5");
    rerender(chart({ locale: "en-US" }));
    expect(start()).toBe("6");
    rerender(chart({ weekStartsOn: 6 }));
    expect(start()).toBe("7");
  });

  it("marks today, in words too", () => {
    render(chart({ today: "2026-04-02" }));
    expect(slots("today")).toHaveLength(1);
    expect(said()).toBe("Thursday, 2 April 2026: 9 commits, Today");
  });

  it("lists the months with their sums and best days", () => {
    render(chart());
    expect(table()).toEqual([
      ["Month", "Total", "Highest day"],
      ["March 2026", "4 commits", "3 commits, 29 March 2026"],
      ["April 2026", "9 commits", "9 commits, 2 April 2026"],
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Total: 13 commits. Highest: 9 commits on 2 April 2026.",
    );
  });

  it("lists the days when asked, and writes the sum", () => {
    render(chart({ table: "days", showTotal: true }));
    expect(table()).toHaveLength(8);
    expect(table()[2]).toEqual(["28 March 2026", "No data"]);
    expect(slots("total")[0]).toHaveTextContent("13 commits");
  });

  it("picks a day and lets go of it", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange, view: "months" }));
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-04-01");
    expect(slots("picked")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Deselect Wednesday, 1 April 2026" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("keeps the picked day and the reader's place while the data is away", async () => {
    const { rerender } = render(chart({ defaultValue: null }));
    await userEvent.tab();
    await userEvent.keyboard("{ArrowUp}{Enter}{ArrowUp}");
    rerender(chart({ defaultValue: null, data: [], loading: true }));
    rerender(chart({ defaultValue: null }));
    expect(slots("picked")).toHaveLength(1);
    expect(said()).toBe("Tuesday, 31 March 2026: Nothing");
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: /^Deselect Wednesday, 1 April/ })).toBeVisible();
  });

  it("takes the words for the steps of its key", () => {
    render(chart({ rangeLabel: (from, to) => `${from} bis ${to}` }));
    expect(slots("legend-range")[0]).toHaveTextContent("0 commits bis 2 commits");
  });

  it("finds the day under a pointer, and none in the free corner", () => {
    // Two weeks of seven days, from Friday to Thursday.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 20, 70));
    render(chart());
    const at = (clientX: number, clientY: number) =>
      fireEvent.pointerMove(slots("day")[0] as HTMLElement, {
        clientX,
        clientY,
        pointerType: "mouse",
      });
    at(15, 5);
    expect(said()).toBe("Monday, 30 March 2026: Nothing");
    at(5, 65);
    expect(said()).toBe("Sunday, 29 March 2026: 3 commits");
    at(5, 5);
    expect(slots("active")).toHaveLength(0);
  });

  it("draws a range without data around it, one day, and no data at all", () => {
    const { rerender } = render(chart({ from: "2026-01-01", to: "2026-12-31" }));
    expect(slots("day")).toHaveLength(365);
    rerender(chart({ from: "2026-04-02", to: "2026-04-02" }));
    expect(slots("day")).toHaveLength(1);
    expect(slots("month-name")[0]).toHaveTextContent("Apr");
    rerender(chart({ data: [] }));
    expect(screen.getByRole("figure")).toHaveTextContent("No data");
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

describe("CalendarHeatmap with categories", () => {
  it("tells kinds apart by more than colour, and counts them", () => {
    render(
      <CalendarHeatmap
        data={[
          { date: "2026-03-02", category: "done" },
          { date: "2026-03-03", category: "missed" },
          { date: "2026-03-04", category: "done" },
          { date: "2026-03-05", category: "typo" },
        ]}
        categories={[
          { key: "done", label: "Done" },
          { key: "missed", label: "Missed" },
        ]}
        label="Commits"
        locale="en-GB"
      />,
    );
    const [done, missed, , unknown] = slots("day");
    expect(done?.className).not.toBe(missed?.className);
    expect(unknown).toHaveAttribute("data-missing");
    expect(said()).toBe("Thursday, 5 March 2026: No data");
    expect(table()).toEqual([
      ["Month", "Done", "Missed"],
      ["March 2026", "2", "1"],
    ]);
    expect(slots("category").map((kind) => kind.textContent)).toEqual([
      "Done",
      "Missed",
      "No data",
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("Done: 2, Missed: 1");
  });
});
