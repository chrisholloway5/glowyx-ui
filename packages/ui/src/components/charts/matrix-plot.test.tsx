import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChartFigure } from "./chart-figure.js";
import { MatrixPlot, type MatrixPlotProps } from "./matrix-plot.js";

const names = ["Ada", "Bo", "Cleo"];
const rows = names.map((name) => ({ id: name, label: name }));
/** The places of the lower half. */
const places = [3, 6, 7];

function Plot(props: Partial<MatrixPlotProps>) {
  return (
    <ChartFigure
      slot="plot"
      label="Pairs"
      empty={false}
      table={{ head: [], rows: [] }}
      handle={{
        label: "Pairs",
        rows: [],
        values: [],
        visible: [],
        series: [],
        show: () => {},
        hide: () => {},
      }}
    >
      <MatrixPlot
        slot="plot"
        label="Pairs"
        rows={rows}
        columns={rows}
        cellAt={() => ({ fill: "red" })}
        items={places.map(String)}
        places={places}
        nameAt={(index) => `mark ${index}`}
        textAt={(index) => `Mark ${index} of the half`}
        tooltipAt={(index) => ({ title: `Tooltip ${index}`, rows: [] })}
        maxWidth="10rem"
        actionText={(name, picked) => `${picked ? "Deselect" : "Select"} ${name}`}
        hintLabel="Point at one"
        {...props}
      />
    </ChartFigure>
  );
}

describe("MatrixPlot", () => {
  it("starts at the first mark that has something", () => {
    render(<Plot filled={(index) => index === 2} />);
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("Mark 2 of the half");
  });

  it("walks through the places that there are, and shows the tooltip of the mark", async () => {
    const user = userEvent.setup();
    render(<Plot />);
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("Mark 1 of the half");
    expect(screen.getByText("Tooltip 1")).toBeTruthy();
    // Above and to the right of it there is no cell.
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("Mark 2 of the half");
  });

  it("has no button where nothing can be picked, and picks nothing empty", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Plot />);
    expect(screen.queryByText("Point at one")).toBeNull();

    const onPick = vi.fn();
    rerender(<Plot onPick={onPick} filled={(index) => index !== 1} />);
    await user.tab();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onPick).not.toHaveBeenCalled();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onPick).toHaveBeenCalledExactlyOnceWith(2);
  });
});
