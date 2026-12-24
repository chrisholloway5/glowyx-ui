import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dayBlocks, readDays } from "../../lib/calendar-heatmap-days.js";
import { colorSteps } from "../../lib/chart-color-scale.js";
import { CalendarHeatmapGrid, type CalendarHeatmapGridProps } from "./calendar-heatmap-grid.js";

const draw = (
  from: string,
  to: string,
  { view = "weeks", weekStartsOn = 1, ...props }: Partial<CalendarHeatmapGridProps> = {},
) => {
  const days = readDays([], from, to);
  return render(
    <CalendarHeatmapGrid
      days={days}
      blocks={dayBlocks(days, view, weekStartsOn)}
      view={view}
      cell={1}
      gap={0.25}
      scale={colorSteps([])}
      categories={undefined}
      weekStartsOn={weekStartsOn}
      showDays="some"
      locale="en-US"
      marks={{ today: -1, picked: -1, active: -1 }}
      {...props}
    />,
  );
};
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="calendar-heatmap-${name}"]`));
const texts = (name: string) => slots(name).map((slot) => slot.textContent);

describe("CalendarHeatmapGrid", () => {
  it("names Monday, Wednesday and Friday, wherever the week begins", () => {
    const { unmount } = draw("2026-01-01", "2026-03-31");
    expect(texts("weekday")).toEqual(["Mon", "", "Wed", "", "Fri", "", ""]);
    unmount();
    draw("2026-01-01", "2026-03-31", { weekStartsOn: 0 });
    expect(texts("weekday")).toEqual(["", "Mon", "", "Wed", "", "Fri", ""]);
  });

  it("begins the first week on its weekday", () => {
    // A Thursday.
    const { unmount } = draw("2026-01-01", "2026-01-31");
    expect(slots("day")[0]?.style.gridRowStart).toBe("4");
    unmount();
    draw("2026-01-01", "2026-01-31", { view: "months", weekStartsOn: 0 });
    expect(slots("day")[0]?.style.gridColumnStart).toBe("5");
  });

  it("writes a year in place of January where there is more than one", () => {
    const { unmount } = draw("2025-07-01", "2026-06-30");
    expect(texts("month-name")).toContain("Jan");
    unmount();
    draw("2025-01-01", "2026-12-31");
    expect(texts("month-name")).toEqual(expect.arrayContaining(["2025", "2026", "Feb"]));
    expect(texts("month-name")).not.toContain("Jan");
  });

  it("draws a card for each month, with its year", () => {
    draw("2025-12-15", "2026-02-10", { view: "months", showDays: "none" });
    expect(texts("month-name")).toEqual(["Dec 2025", "Jan 2026", "Feb 2026"]);
    expect(slots("weekday")).toHaveLength(0);
  });

  it("puts an outline on its day", () => {
    draw("2026-01-01", "2026-01-31", { marks: { today: 5, picked: 0, active: 30 } });
    // Tuesday of the second week, and Thursday of the first.
    expect(slots("today")[0]?.style.top).toBe("1.25rem");
    expect(slots("today")[0]?.style.insetInlineStart).toBe("1.25rem");
    expect(slots("picked")[0]?.style.top).toBe("3.75rem");
    expect(slots("active")).toHaveLength(1);
  });
});
