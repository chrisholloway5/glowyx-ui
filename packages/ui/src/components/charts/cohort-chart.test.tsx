import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CohortChart } from "./cohort-chart.js";

const data = [
  { label: "April", size: 200, values: [200, 100, 50] },
  { label: "May", size: 100, values: [100, 80] },
  { label: "June", size: 300, values: [300] },
];
const base = { data, label: "Retention", locale: "en-US" } as const;

const textsOf = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
const row = (name: string) => screen.getByRole("row", { name: new RegExp(`^${name}`) });

describe("CohortChart", () => {
  it("is a figure with a table that everybody sees", () => {
    const ref = createRef<HTMLElement>();
    render(<CohortChart {...base} ref={ref} className="mine" id="kept" />);
    const figure = screen.getByRole("figure", { name: "Retention" });
    expect(ref.current).toBe(figure);
    expect(figure).toHaveClass("mine");
    expect(figure).toHaveAttribute("id", "kept");
    expect(screen.getAllByRole("table")).toHaveLength(1);
    expect(screen.getByRole("table", { name: "Retention" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
      "Cohort",
      "Size",
      "Month",
      "0",
      "1",
      "2",
    ]);
  });

  it("has shares of the size, and blank cells for what is still to come", () => {
    render(<CohortChart {...base} />);
    expect(textsOf(row("April"))).toEqual(["200", "100%", "50%", "25%"]);
    expect(textsOf(row("May"))).toEqual(["100", "100%", "80%", ""]);
    expect(textsOf(row("June"))).toEqual(["300", "100%", "", ""]);
  });

  it("weighs each cohort by its size in the average", () => {
    render(<CohortChart {...base} />);
    // 180 of 300 people, where the mean of the shares would be 65%.
    expect(textsOf(row("Average"))).toEqual(["200", "100%", "60%", "25%"]);
  });

  it("leaves a running period out of the average, and says that it runs", () => {
    const { container } = render(<CohortChart {...base} partialLast />);
    expect(textsOf(row("Average"))).toEqual(["200", "100%", "50%", ""]);
    expect(textsOf(row("May"))[2]).toBe("80%, Not finished yet");
    expect(container.querySelector("[data-slot=cohort-chart-running]")).toHaveTextContent(
      "Not finished yet",
    );
  });

  it("shows counts, with sizes in a format of their own", () => {
    render(
      <CohortChart
        {...base}
        show="count"
        format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
        sizeFormat={{}}
      />,
    );
    expect(textsOf(row("April"))).toEqual(["200", "$200", "$100", "$50"]);
  });

  it("rounds an average of people, and keeps one of other sizes", () => {
    const two = [
      { label: "A", size: 1, values: [1] },
      { label: "B", size: 2, values: [2] },
    ];
    const { rerender } = render(<CohortChart {...base} data={two} sizeFormat={{}} />);
    expect(textsOf(row("Average"))[0]).toBe("2");
    rerender(<CohortChart {...base} data={[{ label: "A", size: 1.5, values: [1] }]} />);
    expect(textsOf(row("Average"))[0]).toBe("1.5");
  });

  it("tells apart what is missing and what has no share", () => {
    render(
      <CohortChart
        {...base}
        data={[
          { label: "April", size: 10, values: [10, null, 5] },
          { label: "May", size: 0, values: [0, 0] },
        ]}
        noValueLabel="Not measured"
      />,
    );
    expect(textsOf(row("April"))[2]).toBe("Not measured");
    expect(textsOf(row("May"))[1]).toContain("–");
    const cells = document.querySelectorAll("[data-slot=cohort-chart-cell][data-kind=missing]");
    expect(cells).toHaveLength(1);
  });

  it("goes on when more are there than began", () => {
    render(<CohortChart {...base} data={[{ label: "April", size: 10, values: [10, 12] }]} />);
    expect(textsOf(row("April"))[2]).toBe("120%");
    expect(document.body.textContent).not.toContain("NaN");
  });

  it("leaves out what is turned off", () => {
    const { container } = render(
      <CohortChart {...base} average={false} showSizes={false} legend={false} summary={false} />,
    );
    expect(screen.queryByRole("row", { name: /^Average/ })).toBeNull();
    expect(screen.queryByRole("columnheader", { name: "Size" })).toBeNull();
    expect(container.querySelector("[data-slot=cohort-chart-legend]")).toBeNull();
  });

  it("sums itself up for screen readers", () => {
    render(<CohortChart {...base} />);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "The average of Month 2 is 25%.",
    );
  });

  it("has words of its own language", () => {
    render(
      <CohortChart
        {...base}
        locale="de-DE"
        indexLabel="Gruppe"
        sizeLabel="Größe"
        periodLabel="Monat"
        averageLabel="Mittel"
        averageText="Mittel in {period} {number}: {value}"
      />,
    );
    expect(screen.getByRole("columnheader", { name: "Gruppe" })).toBeInTheDocument();
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/^Mittel in Monat 2: 25/);
    expect(row("Mittel")).toBeInTheDocument();
  });

  it("picks a cohort by its name, and lets go of it", () => {
    const onValueChange = vi.fn();
    render(<CohortChart {...base} onValueChange={onValueChange} />);
    const may = screen.getByRole("button", { name: "May" });
    fireEvent.click(may);
    expect(onValueChange).toHaveBeenLastCalledWith("May");
    expect(may).toHaveAttribute("aria-pressed", "true");
    expect(row("May")).toHaveAttribute("data-selected");
    fireEvent.click(may);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(may).toHaveAttribute("aria-pressed", "false");
  });

  it("only shows a value that nobody can change", () => {
    render(<CohortChart {...base} value="May" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("rowheader", { name: "May" })).toHaveAttribute("aria-current", "true");
  });

  it("keeps two cohorts of one label apart by their ids", () => {
    const onValueChange = vi.fn();
    render(
      <CohortChart
        {...base}
        data={[
          { id: "a", label: "May", size: 1, values: [1] },
          { id: "b", label: "May", size: 2, values: [2] },
        ]}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.click(screen.getAllByRole("button", { name: "May" })[1] as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith("b");
  });

  it("draws two cohorts of one label without ids", () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    const [first, second] = [
      { label: "May", size: 1, values: [1] },
      { label: "May", size: 2, values: [2] },
    ];
    render(<CohortChart {...base} data={[first, second]} />);
    expect(screen.getAllByRole("rowheader", { name: "May" })).toHaveLength(2);
    expect(complain).not.toHaveBeenCalled();
    complain.mockRestore();
  });

  it("says that it has no data", () => {
    render(<CohortChart {...base} data={[]} emptyLabel="Nobody yet" />);
    expect(screen.getByText("Nobody yet")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("renders the finished table on a server", () => {
    const html = renderToString(<CohortChart {...base} />);
    expect(html).toContain("60%");
    expect(html).toContain("<table");
  });
});
