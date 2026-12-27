import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { MeasureBand } from "../../lib/measure-scale.js";
import { Meter, MeterLabel, type MeterOwnProps, MeterValue } from "./meter.js";

const bands: MeasureBand[] = [
  { to: 80, label: "Enough room", tone: "neutral" },
  { to: 95, label: "Nearly full", tone: "warning" },
  { to: 100, label: "Full", tone: "error" },
];

function Disk(
  props: MeterOwnProps & { min?: number; max?: number; format?: Intl.NumberFormatOptions },
) {
  return (
    <Meter locale="en-US" {...props}>
      <MeterLabel>Storage</MeterLabel>
      <MeterValue />
    </Meter>
  );
}

const meter = () => screen.getByRole("meter", { name: "Storage" });
const slot = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot=${name}]`)];
const shown = () => slot("meter-value")[0]?.textContent;
const widths = () =>
  slot("meter-piece").map(
    (piece) => piece.querySelector<HTMLElement>("[data-slot=meter-indicator]")?.style.width,
  );

describe("Meter", () => {
  it("is a meter with a name, limits and a value", () => {
    render(<Disk value={36} max={50} />);
    expect(meter()).toHaveAttribute("aria-valuenow", "36");
    expect(meter()).toHaveAttribute("aria-valuemin", "0");
    expect(meter()).toHaveAttribute("aria-valuemax", "50");
    expect(meter()).toHaveAttribute("aria-valuetext", "72%");
    expect(shown()).toBe("72%");
    expect(widths()).toEqual(["72%"]);
  });

  it("takes the colour of the band it is in, and says the band with the value", () => {
    const { rerender } = render(<Disk value={62} bands={bands} />);
    expect(meter()).toHaveAttribute("data-tone", "brand");
    expect(meter()).toHaveAttribute("aria-valuetext", "62%, Enough room");
    rerender(<Disk value={80} bands={bands} />);
    expect(meter()).toHaveAttribute("data-tone", "warning");
    expect(meter()).toHaveAttribute("aria-valuetext", "80%, Nearly full");
    rerender(<Disk value={130} bands={bands} />);
    expect(meter()).toHaveAttribute("data-tone", "error");
    rerender(<Disk value={130} bands={bands} tone="success" />);
    expect(meter()).toHaveAttribute("data-tone", "success");
  });

  it("judges nothing without bands", () => {
    render(<Disk value={99} />);
    expect(meter()).toHaveAttribute("data-tone", "brand");
    expect(slot("meter-marks")).toEqual([]);
  });

  it("writes the true value past the limits, and holds the bar and the number for the role", () => {
    const { rerender } = render(<Disk value={56} max={50} />);
    expect(shown()).toBe("112%");
    expect(meter()).toHaveAttribute("aria-valuenow", "50");
    expect(meter()).toHaveAttribute("aria-valuetext", "112%");
    expect(widths()).toEqual(["100%"]);
    rerender(<Disk value={-5} max={50} />);
    expect(shown()).toBe("-10%");
    expect(widths()).toEqual([undefined]);
    expect(meter()).toHaveAttribute("aria-valuenow", "0");
  });

  it("isn't empty or full in words before it is", () => {
    const { rerender } = render(<Disk value={99.7} />);
    expect(shown()).toBe("99%");
    rerender(<Disk value={0.2} />);
    expect(shown()).toBe("1%");
    rerender(<Disk value={100.2} />);
    expect(shown()).toBe("101%");
    // 0.1 + 0.2 of 0.3 is a hair more than all.
    rerender(<Disk value={0.1 + 0.2} max={0.3} />);
    expect(shown()).toBe("100%");
    rerender(<Disk value={0} />);
    expect(shown()).toBe("0%");
  });

  it("formats the value itself with a format", () => {
    render(<Disk value={1234.5} max={2000} format={{ style: "unit", unit: "gigabyte" }} />);
    expect(shown()).toBe("1,234.5 GB");
    expect(meter()).toHaveAttribute("aria-valuetext", "1,234.5 GB");
  });

  it("tells no value from zero", async () => {
    const { rerender } = render(<Disk value={null} />);
    expect(screen.queryByRole("meter")).toBeNull();
    const group = screen.getByRole("group", { name: "Storage" });
    for (const name of ["valuenow", "valuemin", "valuemax", "valuetext"]) {
      expect(group).not.toHaveAttribute(`aria-${name}`);
    }
    expect(shown()).toBe("No data");
    // Base UI hides the value from screen readers, since a meter says it itself. A group doesn't.
    expect(slot("meter-no-value")[0]).toHaveTextContent("No data");
    const pieces = slot("meter-piece")[0]?.className;
    await expectNoA11yViolations(document.body);
    rerender(<Disk value={0} />);
    expect(meter()).toHaveAttribute("aria-valuenow", "0");
    expect(slot("meter-piece")[0]?.className).not.toBe(pieces);
    expect(slot("meter-indicator")).toEqual([]);
  });

  it("has no value where the limits leave none, or for a number that isn't one", () => {
    const { rerender } = render(<Disk value={0} max={0} noValueLabel="No limit set" />);
    expect(shown()).toBe("No limit set");
    expect(screen.queryByRole("meter")).toBeNull();
    rerender(<Disk value={Number.NaN} />);
    expect(shown()).toBe("No data");
  });

  it("shows two pixels at least for a level above zero", () => {
    render(<Disk value={1} max={100_000} />);
    expect(widths()).toEqual(["0%"]);
    expect(slot("meter-indicator")[0]).toHaveClass("min-w-0.5");
  });

  it("fills a segment in part", () => {
    const { rerender } = render(<Disk value={45} track="segments" segments={4} />);
    expect(widths()).toEqual(["100%", "80%", undefined, undefined]);
    rerender(<Disk value={45} track="segments" />);
    expect(widths()).toHaveLength(10);
    rerender(<Disk value={45} track="segments" segments={1000} />);
    expect(widths()).toHaveLength(50);
    rerender(<Disk value={45} track="segments" segments={0} />);
    expect(widths()).toEqual(["45%"]);
  });

  it("marks the borders of its bands and the values it is given", () => {
    render(<Disk value={45} bands={bands} marks={[50, 100, 300]} />);
    expect(slot("meter-band-mark")).toHaveLength(2);
    // What lies past the scale has no place on it.
    expect(slot("meter-mark")).toHaveLength(2);
    expect(slot("meter-marks")[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("writes and says what the caller makes of the value", () => {
    render(
      <Meter
        value={82}
        bands={bands}
        locale="en-US"
        aria-label="Disk"
        getAriaValueText={(text, value, band) => `${text} (${value}): ${band?.label}`}
      >
        <MeterValue>{(text, value, band) => `${text} ${value} ${band?.label}`}</MeterValue>
      </Meter>,
    );
    expect(shown()).toBe("82% 82 Nearly full");
    expect(screen.getByRole("meter", { name: "Disk" })).toHaveAttribute(
      "aria-valuetext",
      "82% (82): Nearly full",
    );
  });

  it("hands on no value and no band, and the noValueLabel as the text, when there is none", () => {
    let reading: [string, number | null, MeasureBand | null] | undefined;
    render(
      <Meter value={null} noValueLabel="Not measured" locale="en-US" aria-label="Storage">
        <MeterValue>
          {(text, value, band) => {
            reading = [text, value, band];
            return text;
          }}
        </MeterValue>
      </Meter>,
    );
    expect(reading).toEqual(["Not measured", null, null]);
  });

  it("asks for a name in its types", () => {
    render(<Meter value={3} aria-label="Named" />);
    // @ts-expect-error: a meter with neither a label nor a name
    render(<Meter value={3} />);
    expect(screen.getAllByRole("meter")).toHaveLength(2);
  });

  it("merges className last, forwards its ref and marks every part", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Meter ref={ref} value={5} className="gap-4" id="disk">
        <MeterLabel className="text-base">Storage</MeterLabel>
        <MeterValue className="text-xs" />
      </Meter>,
    );
    expect(ref.current).toBe(meter());
    expect(meter()).toHaveClass("gap-4");
    expect(meter()).not.toHaveClass("gap-2");
    expect(meter()).toHaveAttribute("id", "disk");
    expect(slot("meter-label")[0]).not.toHaveClass("text-sm");
    expect(slot("meter-value")[0]).not.toHaveClass("text-sm");
    for (const element of meter().querySelectorAll("[class]")) {
      expect(element).toHaveAttribute("data-slot");
    }
  });

  it("renders on a server, and has no axe violations", async () => {
    const all = (
      <>
        <Disk value={82} bands={bands} marks={[50]} />
        <Meter value={3} max={5} track="segments" segments={5} aria-label="Strength" />
      </>
    );
    expect(renderToString(all)).toContain("82%");
    render(all);
    await expectNoA11yViolations(document.body);
  });
});
