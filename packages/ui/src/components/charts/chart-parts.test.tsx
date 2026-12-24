import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Profiler, useLayoutEffect } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog.js";
import { CartesianChart, type CartesianChartProps, useChartLocale } from "./chart-parts.js";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const rows30 = Array.from({ length: 30 }, (_, i) => `Day ${i + 1}`);

function Harness(props: Partial<CartesianChartProps>) {
  return (
    <figure aria-label="Revenue">
      <CartesianChart
        chart="line-chart"
        mode="point"
        label="Revenue"
        descriptionId="d"
        rows={days}
        series={[
          { key: "now", label: "This week", color: "red" },
          { key: "before", label: "Last week", color: "blue" },
        ]}
        values={[
          [1840, 1610, null, 2010, 1720],
          [1610, 1500, 1700, 1900, 1650],
        ]}
        formatValue={(v) => `$${v}`}
        formatTicks={(ticks) => ticks.map((v) => `$${v}`)}
        legend
        swatch="line"
        indexLabel="Day"
        noValueLabel="No data"
        emptyLabel="No data"
        {...props}
      >
        {() => null}
      </CartesianChart>
    </figure>
  );
}

const thirty = {
  rows: rows30,
  series: [{ key: "a", label: "A", color: "red" }],
  values: [rows30.map((_, i) => i * 10)],
};
const eleven = {
  rows: Array.from({ length: 11 }, (_, i) => `Day ${i + 1}`),
  series: [{ key: "a", label: "A", color: "red" }],
  values: [Array.from({ length: 11 }, (_, i) => i * 10)],
};

function Probe() {
  return <p>{new Intl.NumberFormat(useChartLocale(undefined)).format(1840)}</p>;
}

/** Reports each commit as it lands, before any effect of the chart beside it can change what it drew. */
function Commits({ onCommit }: { onCommit: () => void }) {
  useLayoutEffect(onCommit);
  return null;
}

const slider = () => screen.getByRole("slider");
const tooltip = () => document.querySelector("[data-slot=line-chart-tooltip]");
const plot = () => document.querySelector("[data-slot=line-chart-plot]") as HTMLElement;
const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=line-chart-${name}]`);
/** jsdom lays nothing out, so the plot is given a box 400px wide for a pointer to be over. */
const layOut = () =>
  vi.spyOn(plot(), "getBoundingClientRect").mockReturnValue({ left: 0, width: 400 } as DOMRect);
const hover = (clientX: number) => {
  layOut();
  fireEvent.pointerMove(plot(), { clientX, pointerType: "mouse" });
};
const shownLabels = () =>
  Array.from(document.querySelectorAll("[data-slot=line-chart-x-label]"))
    .filter((label) => !label.hasAttribute("data-hidden"))
    .map((label) => label.textContent);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("CartesianChart", () => {
  it("reads every value in a table named by label", () => {
    render(<Harness />);
    const table = screen.getByRole("table", { name: "Revenue" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Day", "This week", "Last week"]);
    for (const header of within(table).getAllByRole("columnheader"))
      expect(header, header.textContent ?? "").toHaveAttribute("scope", "col");
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((h) => h.textContent),
    ).toEqual(days);
    const wed = within(table).getByRole("rowheader", { name: "Wed" }).closest("tr") as HTMLElement;
    expect(
      within(wed)
        .getAllByRole("cell")
        .map((c) => c.textContent),
    ).toEqual(["No data", "$1700"]);
  });

  it("hides its table in a box around it, since a table never shrinks below its content", () => {
    render(<Harness />);
    const table = screen.getByRole("table", { name: "Revenue" });
    expect(table).not.toHaveAttribute("class");
    expect(table).not.toHaveAttribute("data-slot");
    const box = document.querySelector("[data-slot=line-chart-table]");
    expect(box?.tagName).toBe("DIV");
    expect(box).toHaveClass("sr-only");
    expect(table.parentElement).toBe(box);
  });

  it("hides the legend, axes and tooltip from assistive tech", () => {
    render(<Harness />);
    act(() => slider().focus());
    for (const part of ["legend", "y-axis", "x-axis", "tooltip"]) {
      expect(document.querySelector(`[data-slot=line-chart-${part}]`)).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    }
  });

  it("is one tab stop, named by label, that starts at the latest point", () => {
    render(<Harness />);
    expect(screen.getAllByRole("slider")).toHaveLength(1);
    expect(slider()).toHaveAccessibleName("Revenue");
    expect(slider()).toHaveAttribute("min", "0");
    expect(slider()).toHaveAttribute("max", "4");
    act(() => slider().focus());
    expect(slider()).toHaveAttribute("aria-valuetext", "Fri: This week $1720, Last week $1650");
    expect(tooltip()).toHaveTextContent("Fri");
  });

  it("references the description from the cursor only when one is given", () => {
    const { rerender } = render(<Harness />);
    expect(slider()).not.toHaveAttribute("aria-describedby");
    expect(document.querySelector("[data-slot=line-chart-description]")).toBeNull();
    rerender(<Harness description="Takings by day." />);
    expect(slider()).toHaveAttribute("aria-describedby", "d");
    expect(document.getElementById("d")).toHaveTextContent("Takings by day.");
    expect(slider()).toHaveAccessibleDescription("Takings by day.");
  });

  it("moves with the input's value, as the browser's arrows, Home and End set it", () => {
    render(<Harness />);
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Tue:/);
    expect(tooltip()).toHaveTextContent("Tue");
  });

  it("reads noValueLabel for a gap", () => {
    const { rerender } = render(<Harness />);
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "Wed: This week No data, Last week $1700");
    rerender(<Harness noValueLabel="—" />);
    expect(slider()).toHaveAttribute("aria-valuetext", "Wed: This week —, Last week $1700");
  });

  it("jumps a tenth of the points with Page Up and Page Down, at least one", () => {
    const { unmount } = render(<Harness />);
    act(() => slider().focus());
    fireEvent.keyDown(slider(), { key: "PageDown" });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Thu:/);
    for (let i = 0; i < 4; i++) fireEvent.keyDown(slider(), { key: "PageDown" });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Mon:/);
    fireEvent.keyDown(slider(), { key: "PageUp" });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Tue:/);
    unmount();

    render(<Harness {...thirty} />);
    act(() => slider().focus());
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Day 30:/);
    fireEvent.keyDown(slider(), { key: "PageDown" });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Day 27:/);
  });

  it("hides the tooltip on Escape until the next key", () => {
    render(<Harness />);
    act(() => slider().focus());
    expect(tooltip()).not.toBeNull();
    fireEvent.keyDown(slider(), { key: "Escape" });
    expect(tooltip()).toBeNull();
    expect(slider()).toHaveFocus();
    fireEvent.keyDown(slider(), { key: "ArrowLeft" });
    expect(tooltip()).not.toBeNull();
  });

  it("lets Escape bubble when no tooltip shows", () => {
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: a stand-in for a dialog's own key handling
      <div onKeyDown={onKeyDown}>
        <Harness />
      </div>,
    );
    fireEvent.keyDown(slider(), { key: "Escape" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(tooltip()).toBeNull();
    // Once Escape has hidden a tooltip, the next one passes through and doesn't bring it back.
    act(() => slider().focus());
    fireEvent.keyDown(slider(), { key: "Escape" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(tooltip()).toBeNull();
    expect(fireEvent.keyDown(slider(), { key: "Escape" })).toBe(true);
    expect(onKeyDown).toHaveBeenCalledTimes(2);
    expect(tooltip()).toBeNull();
  });

  it("hides its tooltip on Escape without closing a surrounding dialog", async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Sales</DialogTitle>
          <Harness />
        </DialogContent>
      </Dialog>,
    );
    act(() => slider().focus());
    expect(tooltip()).not.toBeNull();
    await user.keyboard("{Escape}");
    expect(tooltip()).toBeNull();
    // Base UI closes a dialog a tick after Escape, so let it settle before asking.
    await act(async () => {});
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("hides a hovered tooltip on Escape, wherever focus is, until the pointer moves", () => {
    render(<Harness />);
    hover(210);
    expect(tooltip()).toHaveTextContent("Wed");
    expect(document.body).toHaveFocus();
    // fireEvent returns false when the default was prevented.
    expect(fireEvent.keyDown(document.body, { key: "Escape" })).toBe(false);
    expect(tooltip()).toBeNull();
    hover(210);
    expect(tooltip()).toHaveTextContent("Wed");
  });

  it("hides a tooltip shown by touch on Escape", () => {
    render(<Harness />);
    layOut();
    fireEvent.pointerDown(plot(), { clientX: 100, pointerType: "touch" });
    expect(tooltip()).toHaveTextContent("Tue");
    expect(fireEvent.keyDown(document.body, { key: "Escape" })).toBe(false);
    expect(tooltip()).toBeNull();
  });

  it("hides a hovered tooltip on Escape without closing a surrounding dialog", async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Sales</DialogTitle>
          <Harness />
        </DialogContent>
      </Dialog>,
    );
    // A tick after it opens, Base UI focuses the first control inside: let that land before moving focus.
    await waitFor(() => expect(slider()).toHaveFocus());
    const dialog = screen.getByRole("dialog");
    act(() => dialog.focus());
    hover(210);
    expect(tooltip()).toHaveTextContent("Wed");
    expect(dialog).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(tooltip()).toBeNull();
    // Base UI closes a dialog a tick after Escape, so let it settle before asking.
    await act(async () => {});
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // The mouse drifts and brings the tooltip back, but the next Escape is the dialog's all the same.
    hover(212);
    expect(tooltip()).toHaveTextContent("Wed");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("keeps one Escape for each visit, however often the mouse brings the tooltip back", () => {
    render(<Harness />);
    /** Whether the chart kept the press: fireEvent returns false when the default was prevented. */
    const keepsEscape = () => {
      expect(tooltip()).not.toBeNull();
      const kept = !fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
      expect(tooltip()).toBeNull();
      return kept;
    };
    const leave = () => fireEvent.pointerLeave(plot(), { pointerType: "mouse" });
    hover(210);
    expect(keepsEscape()).toBe(true);
    for (const x of [212, 214]) {
      hover(x);
      expect(keepsEscape(), `mouse at ${x}`).toBe(false);
    }

    // The mouse coming back, focus, a key, a new value and a finger each start another visit.
    leave();
    hover(210);
    expect(keepsEscape(), "mouse again").toBe(true);
    leave();
    act(() => slider().focus());
    expect(keepsEscape(), "focus").toBe(true);
    for (const key of ["ArrowLeft", "PageDown"]) {
      fireEvent.keyDown(slider(), { key });
      expect(keepsEscape(), key).toBe(true);
    }
    // Assistive tech can move a slider with no key at all.
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(keepsEscape(), "a new value").toBe(true);
    act(() => slider().blur());
    hover(210);
    expect(keepsEscape(), "mouse after focus").toBe(true);
    // On a laptop with a touch screen, the mouse can still rest on the plot.
    for (const x of [100, 300]) {
      fireEvent.pointerDown(plot(), { clientX: x, pointerType: "touch" });
      expect(keepsEscape(), `finger at ${x}`).toBe(true);
    }
    // Sliding is the same visit: Escape must still reach a dialog around the chart.
    fireEvent.pointerMove(plot(), { clientX: 310, pointerType: "touch" });
    expect(keepsEscape(), "the same finger").toBe(false);
  });

  it("keeps Escape from other listeners only while a tooltip shows", () => {
    const onKeyDown = vi.fn();
    // As a Radix dialog listens: capturing, on the document, since before the tooltip showed.
    document.addEventListener("keydown", onKeyDown, true);
    onTestFinished(() => document.removeEventListener("keydown", onKeyDown, true));
    render(<Harness />);
    hover(210);
    fireEvent.keyDown(document.body, { key: "a" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(tooltip()).not.toBeNull();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(fireEvent.keyDown(document.body, { key: "Escape" })).toBe(true);
    expect(onKeyDown).toHaveBeenCalledTimes(2);
  });

  it("leaves an Escape that ends text composition alone", () => {
    render(<Harness />);
    hover(210);
    expect(fireEvent.keyDown(document.body, { key: "Escape", isComposing: true })).toBe(true);
    expect(tooltip()).toHaveTextContent("Wed");
  });

  it("follows a pointer to the nearest point, and hides when it leaves", () => {
    const { rerender } = render(<Harness />);
    vi.spyOn(plot(), "getBoundingClientRect").mockReturnValue({
      left: 0,
      width: 400,
    } as DOMRect);
    fireEvent.pointerMove(plot(), { clientX: 210, pointerType: "mouse" });
    expect(tooltip()).toHaveTextContent("Wed");
    fireEvent.pointerLeave(plot(), { pointerType: "mouse" });
    expect(tooltip()).toBeNull();

    rerender(<Harness mode="band" />);
    vi.spyOn(plot(), "getBoundingClientRect").mockReturnValue({
      left: 0,
      width: 400,
    } as DOMRect);
    fireEvent.pointerMove(plot(), { clientX: 210, pointerType: "mouse" });
    expect(tooltip()).toHaveTextContent("Wed");
  });

  it("goes back to the slider's row when the pointer leaves a chart with the focus", () => {
    render(<Harness />);
    act(() => slider().focus());
    fireEvent.change(slider(), { target: { value: "3" } });
    hover(100);
    expect(tooltip()).toHaveTextContent("Tue");
    fireEvent.pointerLeave(plot(), { pointerType: "mouse" });
    expect(tooltip()).toHaveTextContent("Thu");
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Thu:/);
  });

  it("hides the tooltip on blur, unless the mouse is still over the plot", () => {
    render(<Harness />);
    act(() => slider().focus());
    expect(tooltip()).toHaveTextContent("Fri");
    act(() => slider().blur());
    expect(tooltip()).toBeNull();

    act(() => slider().focus());
    hover(210);
    act(() => slider().blur());
    expect(tooltip()).toHaveTextContent("Wed");
    fireEvent.pointerLeave(plot(), { pointerType: "mouse" });
    expect(tooltip()).toBeNull();
  });

  it("puts the tooltip on the roomier side of its point", () => {
    render(<Harness />);
    // Five points span the plot, so the first two are in its left half and the last two in its right.
    for (const [row, side] of [
      ["0", "right"],
      ["1", "right"],
      ["3", "left"],
      ["4", "left"],
    ] as const) {
      fireEvent.change(slider(), { target: { value: row } });
      expect(tooltip(), `row ${row}`).toHaveAttribute("data-side", side);
    }
  });

  it("keeps a touch's tooltip after the finger lifts, until a press elsewhere", () => {
    render(<Harness />);
    vi.spyOn(plot(), "getBoundingClientRect").mockReturnValue({ left: 0, width: 400 } as DOMRect);
    fireEvent.pointerDown(plot(), { clientX: 100, pointerType: "touch" });
    fireEvent.pointerMove(plot(), { clientX: 100, pointerType: "touch" });
    expect(tooltip()).toHaveTextContent("Tue");
    fireEvent.pointerLeave(plot(), { pointerType: "touch" });
    expect(tooltip()).toHaveTextContent("Tue");
    fireEvent.pointerDown(plot(), { clientX: 300, pointerType: "touch" });
    expect(tooltip()).toHaveTextContent("Thu");
    fireEvent.pointerDown(document.body, { pointerType: "touch" });
    expect(tooltip()).toBeNull();
  });

  it("hides a touch's tooltip when focus goes into a layer without the plot, and not otherwise", () => {
    render(
      <>
        <button type="button">Filter</button>
        <div role="dialog" aria-label="Details" tabIndex={-1} />
        <section aria-label="Sales" tabIndex={-1}>
          <Harness />
        </section>
      </>,
    );
    layOut();
    const tap = () => fireEvent.pointerDown(plot(), { clientX: 100, pointerType: "touch" });
    const elsewhere = screen.getByRole("dialog", { name: "Details" });
    tap();
    // A tap inside a dialog moves focus to the dialog itself, which is around the plot.
    act(() => screen.getByRole("region", { name: "Sales" }).focus());
    expect(tooltip()).toHaveTextContent("Tue");
    // A popover that the tap closes gives the focus back to its button.
    act(() => screen.getByRole("button", { name: "Filter" }).focus());
    expect(tooltip()).toHaveTextContent("Tue");
    act(() => elsewhere.focus());
    expect(tooltip()).toBeNull();
    tap();
    act(() => slider().focus());
    expect(tooltip()).toHaveTextContent("Tue");
    // A mouse's tooltip stays for as long as the mouse does.
    hover(210);
    act(() => elsewhere.focus());
    expect(tooltip()).toHaveTextContent("Wed");
  });

  it("keeps the tooltip of a tap that takes the focus from the slider", () => {
    render(<Harness />);
    layOut();
    act(() => slider().focus());
    fireEvent.pointerDown(plot(), { clientX: 100, pointerType: "touch" });
    act(() => slider().blur());
    expect(tooltip()).toHaveTextContent("Tue");
    fireEvent.pointerDown(document.body, { pointerType: "touch" });
    expect(tooltip()).toBeNull();
    // Keys take the tooltip over from the finger, and then it goes when the focus does.
    fireEvent.pointerDown(plot(), { clientX: 100, pointerType: "touch" });
    act(() => slider().focus());
    fireEvent.keyDown(slider(), { key: "Tab" });
    act(() => slider().blur());
    expect(tooltip()).toBeNull();
  });

  it("hides a tooltip when the finger turns out to scroll the page", () => {
    render(<Harness />);
    layOut();
    fireEvent.pointerDown(plot(), { clientX: 100, pointerType: "touch" });
    expect(tooltip()).toHaveTextContent("Tue");
    fireEvent.pointerCancel(plot(), { pointerType: "touch" });
    fireEvent.pointerLeave(plot(), { pointerType: "touch" });
    expect(tooltip()).toBeNull();
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Fri:/);
  });

  it("keeps the reader's row while the focus is away", () => {
    render(<Harness />);
    act(() => slider().focus());
    fireEvent.change(slider(), { target: { value: "1" } });
    act(() => slider().blur());
    expect(tooltip()).toBeNull();
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Tue:/);
    act(() => slider().focus());
    expect(tooltip()).toHaveTextContent("Tue");
    act(() => slider().blur());

    // A pointer that comes and goes in the meantime takes its own row with it.
    hover(310);
    expect(tooltip()).toHaveTextContent("Thu");
    fireEvent.pointerLeave(plot(), { pointerType: "mouse" });
    act(() => slider().focus());
    expect(tooltip()).toHaveTextContent("Tue");
    fireEvent.pointerDown(plot(), { clientX: 400, pointerType: "touch" });
    act(() => slider().blur());
    expect(tooltip()).toHaveTextContent("Fri");
    fireEvent.pointerDown(document.body, { pointerType: "touch" });
    act(() => slider().focus());
    expect(tooltip()).toHaveTextContent("Tue");
  });

  it("starts at the latest row after a pointer alone was here", () => {
    render(<Harness />);
    hover(110);
    expect(tooltip()).toHaveTextContent("Tue");
    fireEvent.pointerLeave(plot(), { pointerType: "mouse" });
    act(() => slider().focus());
    expect(tooltip()).toHaveTextContent("Fri");
  });

  it("takes no pointer on the y axis, which is outside the plot", () => {
    render(<Harness />);
    expect(part("y-axis")).toHaveClass("pointer-events-none");
  });

  it("lays its unseen input over the whole plot, so focus scrolls all of it into view", () => {
    render(<Harness />);
    expect(slider().parentElement).toBe(plot());
    expect(slider()).toHaveClass("absolute", "inset-0", "size-full", "opacity-0");
    expect(slider()).toHaveClass("pointer-events-none");
    expect(slider()).not.toHaveClass("sr-only");
  });

  it("scrolls into view when it takes the focus, and not when the window does", () => {
    // jsdom has no scrollIntoView.
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    onTestFinished(() => {
      Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    });
    render(<Harness />);
    act(() => slider().focus());
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    expect(scrollIntoView.mock.contexts[0]).toBe(slider());
    // A window that loses the focus and gets it back blurs and focuses the input, which stays the active element.
    fireEvent.blur(slider());
    expect(slider()).toHaveFocus();
    fireEvent.focus(slider());
    expect(tooltip()).not.toBeNull();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    act(() => slider().blur());
    act(() => slider().focus());
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it("keeps the cursor on a real point when the data shrinks", () => {
    const { rerender } = render(<Harness />);
    act(() => slider().focus());
    expect(slider()).toHaveAttribute("max", "4");
    rerender(
      <Harness
        rows={["Mon", "Tue"]}
        values={[
          [1840, 1610],
          [1610, 1500],
        ]}
      />,
    );
    expect(slider()).toHaveAttribute("max", "1");
    expect(slider()).toHaveValue("1");
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Tue:/);
    expect(tooltip()).toHaveTextContent("Tue");
    rerender(<Harness rows={[]} values={[[], []]} />);
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  describe("when the rows change while the focus is away", () => {
    const rows = (...names: string[]) => ({
      rows: names,
      series: [{ key: "a", label: "A", color: "red" }],
      values: [names.map((_, i) => i)],
    });
    const leaveOn = (row: string) => {
      act(() => slider().focus());
      fireEvent.change(slider(), { target: { value: row } });
      act(() => slider().blur());
    };

    it("starts at the latest of rows that don't have the one left", () => {
      const { rerender } = render(<Harness {...rows("Mon", "Tue", "Wed")} />);
      leaveOn("1");
      rerender(<Harness {...thirty} />);
      expect(slider().getAttribute("aria-valuetext")).toMatch(/^Day 30:/);
      act(() => slider().focus());
      expect(tooltip()).toHaveTextContent("Day 30");
    });

    it("finds the row left by its label", () => {
      const { rerender } = render(<Harness {...rows("Mon", "Tue", "Wed")} />);
      leaveOn("1");
      rerender(<Harness {...rows("Tue", "Wed", "Thu", "Fri")} />);
      act(() => slider().focus());
      expect(tooltip()).toHaveTextContent("Tue");
    });

    it("starts at the latest when several rows have the label left", () => {
      const { rerender } = render(<Harness {...rows("Mon", "Tue", "Wed")} />);
      leaveOn("2");
      rerender(<Harness {...rows("Mon", "Tue", "Wed", "Mon", "Tue", "Wed")} />);
      act(() => slider().focus());
      expect(slider()).toHaveValue("5");
    });
  });

  it("shows no tooltip when rows return after an empty spell", () => {
    const { rerender } = render(<Harness />);
    act(() => slider().focus());
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(tooltip()).toHaveTextContent("Tue");
    rerender(<Harness rows={[]} values={[[], []]} />);
    expect(screen.queryByRole("slider")).toBeNull();
    rerender(<Harness />);
    expect(tooltip()).toBeNull();
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Fri:/);
    hover(210);
    expect(tooltip()).toHaveTextContent("Wed");
    fireEvent.pointerLeave(plot(), { pointerType: "mouse" });
    expect(tooltip()).toBeNull();
  });

  it("forgets a mouse that was over the plot when every value went missing", () => {
    const { rerender } = render(<Harness />);
    hover(210);
    rerender(<Harness values={[days.map(() => null), days.map(() => null)]} />);
    expect(screen.getByText("No data")).toBeInTheDocument();
    rerender(<Harness />);
    expect(tooltip()).toBeNull();
    act(() => slider().focus());
    expect(tooltip()).toHaveTextContent("Fri");
    act(() => slider().blur());
    expect(tooltip()).toBeNull();
  });

  it("draws no legend with legend={false}", () => {
    const { rerender } = render(<Harness />);
    expect(part("legend")).toHaveTextContent("This week");
    rerender(<Harness legend={false} />);
    expect(part("legend")).toBeNull();
  });

  it("leaves a gutter as wide as its longest tick", () => {
    // The ticks run $-20, $0, $20 and $40: the longest is the first, at four characters, and one is added.
    const values = [
      [-20, 40],
      [10, 20],
    ];
    const { rerender } = render(<Harness rows={["Mon", "Tue"]} values={values} />);
    for (const name of ["plot", "x-axis"])
      expect(part(name)?.style.getPropertyValue("--chart-gutter")).toBe("calc(5ch + 0.5rem)");
    // From $0 to $3000 the longest is the last, at five.
    rerender(<Harness />);
    expect(part("plot")?.style.getPropertyValue("--chart-gutter")).toBe("calc(6ch + 0.5rem)");
  });

  it("keeps the server's labels without ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    render(<Harness {...thirty} />);
    expect(shownLabels()).toEqual(["Day 5", "Day 10", "Day 15", "Day 20", "Day 25", "Day 30"]);
  });

  describe("thinning", () => {
    function observe() {
      const live = new Set<ResizeObserverCallback>();
      class Recording {
        constructor(private callback: ResizeObserverCallback) {}
        observe() {
          live.add(this.callback);
        }
        unobserve() {}
        disconnect() {
          live.delete(this.callback);
        }
      }
      vi.stubGlobal("ResizeObserver", Recording);
      vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(40);
      const axisWidth = { current: 1000 };
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(
        () => axisWidth.current,
      );
      // The oldest last, so that one left behind has the last word.
      const notify = () => {
        for (const callback of [...live].reverse()) callback([], {} as ResizeObserver);
      };
      return { axisWidth, notify, fire: () => act(notify) };
    }
    const day = (...numbers: number[]) => numbers.map((n) => `Day ${n}`);

    it("thins its labels to fit once it measures", () => {
      const { axisWidth, fire } = observe();
      render(<Harness {...eleven} />);
      expect(shownLabels()).toEqual(day(1, 3, 5, 7, 9, 11));
      expect(document.querySelector("[data-slot=line-chart-x-axis]")).not.toHaveAttribute(
        "data-measured",
      );
      fire();
      expect(shownLabels()).toEqual(day(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11));
      expect(document.querySelector("[data-slot=line-chart-x-axis]")).toHaveAttribute(
        "data-measured",
      );
      axisWidth.current = 200;
      fire();
      expect(shownLabels()).toEqual(day(3, 7, 11));
    });

    it("gives its labels the slot their stride leaves", () => {
      const { fire } = observe();
      render(<Harness {...eleven} />);
      const slot = () => Number(part("x-axis")?.style.getPropertyValue("--chart-label-slot"));
      // Every second one of eleven points is labelled, so labels sit a fifth of the axis apart.
      expect(slot()).toBeCloseTo(0.2 / 1.5, 6);
      fire();
      // Measured, they all fit, a tenth apart.
      expect(slot()).toBeCloseTo(0.1 / 1.5, 6);
    });

    it("measures again when the rows change", () => {
      const { fire } = observe();
      const { rerender } = render(<Harness {...eleven} />);
      fire();
      expect(shownLabels()).toEqual(day(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11));
      rerender(<Harness {...thirty} />);
      // Until it measures, the new rows show the server's labels, not the old stride.
      expect(shownLabels()).toEqual(["Day 5", "Day 10", "Day 15", "Day 20", "Day 25", "Day 30"]);
      fire();
      // Thirty 40px labels don't all fit in 1000px, so it thins them, and the latest stays.
      expect(shownLabels().length).toBeLessThan(30);
      expect(shownLabels().at(-1)).toBe("Day 30");
      expect(shownLabels().length).toBeGreaterThan(6);
      rerender(<Harness {...eleven} />);
      fire();
      expect(shownLabels()).toEqual(day(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11));
    });

    it("drops the measured stride in the same commit as new rows", () => {
      const { fire } = observe();
      const commits: { measured: boolean; labels: (string | null)[] }[] = [];
      const onCommit = () => {
        const measured = document.querySelector("[data-slot=line-chart-x-axis][data-measured]");
        commits.push({ measured: measured !== null, labels: shownLabels() });
      };
      const page = (props: Partial<CartesianChartProps>) => (
        <>
          <Harness {...props} />
          <Commits onCommit={onCommit} />
        </>
      );
      const { rerender } = render(page(eleven));
      fire();
      const all = day(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11);
      expect(shownLabels()).toEqual(all);

      // The same labels in a new array keep their measurement.
      commits.length = 0;
      rerender(page({ ...eleven, rows: [...eleven.rows] }));
      expect(commits[0]).toEqual({ measured: true, labels: all });

      // Other labels start from the server's every second one, even when there are as many.
      const longer = eleven.rows.map((row) => `${row}, a longer name`);
      const everySecond = longer.filter((_, i) => i % 2 === 0);
      commits.length = 0;
      rerender(page({ ...eleven, rows: longer }));
      expect(commits[0]).toEqual({ measured: false, labels: everySecond });
      fire();

      commits.length = 0;
      rerender(page(thirty));
      expect(commits[0]).toEqual({ measured: false, labels: day(5, 10, 15, 20, 25, 30) });

      fire();
      commits.length = 0;
      rerender(page({ ...thirty, mode: "band" }));
      expect(commits[0]).toEqual({ measured: false, labels: day(5, 10, 15, 20, 25, 30) });
    });

    it("never takes other labels' stride for its own", () => {
      const { axisWidth, notify, fire } = observe();
      let onCommit = () => {};
      const page = (props: Partial<CartesianChartProps>) => (
        <>
          <Harness {...props} />
          <Commits onCommit={() => onCommit()} />
        </>
      );
      const { rerender } = render(page(eleven));
      fire();
      const all = day(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11);
      expect(shownLabels()).toEqual(all);
      // By the time the new labels are in, only their own observer is there to call.
      onCommit = () => {
        axisWidth.current = 200;
        notify();
      };
      rerender(page(thirty));
      onCommit = () => {};
      rerender(page(eleven));
      // The server's, until these are measured again.
      expect(shownLabels()).toEqual(day(1, 3, 5, 7, 9, 11));
    });

    it("draws nothing again when a resize leaves the stride as it was", () => {
      const { axisWidth, fire } = observe();
      const onRender = vi.fn();
      render(
        <Profiler id="chart" onRender={onRender}>
          <Harness {...eleven} />
        </Profiler>,
      );
      fire();
      // React may draw once more before it settles on a state that stays the same.
      fire();
      onRender.mockClear();
      axisWidth.current = 990;
      fire();
      expect(onRender).not.toHaveBeenCalled();
      axisWidth.current = 200;
      fire();
      expect(onRender).toHaveBeenCalled();
    });

    it("thins its labels once a hidden chart gets a width", () => {
      const { axisWidth, fire } = observe();
      axisWidth.current = 0;
      render(<Harness {...eleven} />);
      fire();
      expect(shownLabels()).toEqual(day(1, 3, 5, 7, 9, 11));
      expect(document.querySelector("[data-slot=line-chart-x-axis]")).not.toHaveAttribute(
        "data-measured",
      );
      axisWidth.current = 200;
      fire();
      expect(shownLabels()).toEqual(day(3, 7, 11));
    });
  });

  it("shows emptyLabel, with no cursor, legend or table, without data", () => {
    const { rerender } = render(
      <Harness
        values={[
          [null, null],
          [null, null],
        ]}
        rows={["a", "b"]}
      />,
    );
    expect(screen.getByText("No data")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.querySelector("[data-slot=line-chart-legend]")).toBeNull();
    expect(document.querySelector("[data-slot=line-chart-x-axis]")).toBeNull();
    rerender(
      <Harness
        emptyLabel="Nothing yet"
        values={[
          [null, null],
          [null, null],
        ]}
        rows={["a", "b"]}
      />,
    );
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });

  it("hydrates without a mismatch in another locale", async () => {
    const html = renderToString(<Probe />);
    expect(html).toContain("1,840");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    // Also when the test fails, or what it leaves would break the next one.
    onTestFinished(() => container.remove());

    const Original = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser might.
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(container, <Probe />, { onRecoverableError });
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("1.840");
  });

  it("has no axe violations", async () => {
    const { container, rerender } = render(<Harness />);
    await expectNoA11yViolations(document.body);
    act(() => slider().focus());
    await expectNoA11yViolations(document.body);
    rerender(<Harness rows={["Mon"]} values={[[1840], [1610]]} />);
    await expectNoA11yViolations(document.body);
    rerender(<Harness values={[[null], [null]]} rows={["Mon"]} />);
    await expectNoA11yViolations(container);
  });
});
