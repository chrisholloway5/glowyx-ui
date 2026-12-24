import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { PolarGrid, type PolarGridProps } from "./polar-grid.js";

const around = (labels: string[]) =>
  labels.map((label, i) => ({ label, angle: (i * 360) / labels.length }));
const qualities = around(["Speed", "Ease of use", "Accessibility", "Price"]);
const rings = [0.5, 1].map((fraction) => ({ fraction, text: String(fraction * 100) }));

const Grid = (props: Partial<PolarGridProps>) => (
  <PolarGrid slot="radar" axes={qualities} rings={rings} {...props} />
);
const all = (part: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot=radar-${part}]`));
const room = () => (all("room")[0] as HTMLElement).style;
const side = () => Number(/min\(([\d.]+)rem/.exec(room().getPropertyValue("--polar-side"))?.[1]);
const above = () => Number.parseFloat(room().getPropertyValue("--polar-top"));

describe("PolarGrid", () => {
  it("draws a ring for each fraction and a spoke for each axis, clockwise from the top", () => {
    render(<Grid inner={20} />);
    expect(all("ring").map((ring) => ring.getAttribute("r"))).toEqual(["60", "100"]);
    const spokes = all("spoke").map((line) =>
      ["x1", "y1", "x2", "y2"].map((name) => Number(line.getAttribute(name))),
    );
    expect(spokes).toEqual([
      [0, -20, 0, -100],
      [20, 0, 100, 0],
      [0, 20, 0, 100],
      [-20, 0, -100, 0],
    ]);
  });

  it("joins the spokes with straight lines, where there are three", () => {
    const { rerender } = render(<Grid shape="polygon" />);
    expect(all("ring")[1]).toHaveAttribute("points", "0,-100 100,0 0,100 -100,0");
    rerender(<Grid shape="polygon" axes={qualities.slice(0, 2)} />);
    expect(all("ring")[1]).toHaveAttribute("r", "100");
  });

  it("leaves out the spokes when told to, and rings that are nowhere", () => {
    render(<Grid spokes={false} rings={[{ fraction: Number.NaN }, { fraction: -1 }, ...rings]} />);
    expect(all("spoke")).toHaveLength(0);
    expect(all("ring")).toHaveLength(2);
  });

  it("anchors each name by its angle, whichever way the page reads", () => {
    render(
      <div dir="rtl">
        <Grid />
      </div>,
    );
    const [top, right, bottom, left] = all("name").map(({ style }) => style);
    expect(top).toMatchObject({ transform: "translate(-50%, -100%)", textAlign: "center" });
    expect(right).toMatchObject({ transform: "translate(0%, -50%)", textAlign: "left" });
    expect(bottom).toMatchObject({ transform: "translate(-50%, 0%)", textAlign: "center" });
    expect(left).toMatchObject({ transform: "translate(-100%, -50%)", textAlign: "right" });
  });

  it("makes its margin from the longest word, up to 7.5rem or 30% of the width", () => {
    const { rerender } = render(<Grid axes={around(["N", "E", "S", "W"])} />);
    const short = side();
    rerender(<Grid />);
    const medium = side();
    rerender(<Grid axes={around(["Speed", "Donaudampfschifffahrtsgesellschaft", "Price"])} />);
    expect(short).toBeLessThan(2);
    expect(medium).toBeGreaterThan(5);
    expect(side()).toBe(7.5);
    expect(room().getPropertyValue("--polar-side")).toBe("min(7.5rem, 30cqi)");
  });

  it("makes room above for a name of several lines", () => {
    const { rerender } = render(<Grid />);
    const one = above();
    rerender(<Grid axes={around(["How quickly we answer a question", "Speed", "Price"])} />);
    expect(above()).toBeGreaterThan(one + 1);
  });

  it("gives every axis a number for a narrow chart, with a key below that is read out", () => {
    render(<Grid />);
    expect(all("name-number").map((el) => el.textContent)).toEqual(["1", "2", "3", "4"]);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "1 Speed",
      "2 Ease of use",
      "3 Accessibility",
      "4 Price",
    ]);
  });

  it("keeps the hours of a clock as they are at any width", () => {
    const hours = ["0:00", "6:00", "12:00", "18:00"];
    render(<Grid axes={hours.map((label, i) => ({ label, angle: i * 90 }))} />);
    expect(all("name").map((el) => el.textContent)).toEqual(hours);
    expect(all("key")).toHaveLength(0);
  });

  it("keeps short names at any width", () => {
    render(<Grid axes={around(["Mon", "Tue", "Wed", "Thu"])} />);
    expect(all("name-number")).toHaveLength(0);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("draws the spoke of an axis without a name, and counts it out", () => {
    render(<Grid axes={around(["Midnight", "", "Noon", ""])} />);
    expect(all("spoke")).toHaveLength(4);
    expect(all("name")).toHaveLength(2);
    expect(screen.getAllByRole("listitem")[1]).toHaveTextContent("2 Noon");
  });

  it("marks the active axis: its spoke, its name and its line in the key", () => {
    const { rerender } = render(<Grid active={2} />);
    for (const part of ["spoke", "name", "key-item"]) {
      expect(all(part).map((el) => el.hasAttribute("data-active"))).toEqual([
        false,
        false,
        true,
        false,
      ]);
    }
    rerender(<Grid active={null} />);
    expect(document.querySelector("[data-active]")).toBeNull();
  });

  it("writes the rings' numbers beside the first spoke", () => {
    render(<Grid axes={qualities.map((axis) => ({ ...axis, angle: axis.angle + 90 }))} />);
    expect(all("ring-text").map((el) => [el.textContent, el.style.left, el.style.top])).toEqual([
      ["100", "calc(100% + 0.125rem)", "50%"],
      ["50", "calc(75% + 0.125rem)", "50%"],
    ]);
  });

  it("leaves out every second number where rings lie close, but never the rim's", () => {
    const at = (fractions: number[], axes = qualities) => {
      cleanup();
      render(
        <Grid
          axes={axes}
          rings={fractions.map((fraction) => ({ fraction, text: `${fraction * 100}` }))}
        />,
      );
      return all("ring-text").map((el) => /@max-\[\d+rem\]:hidden/.exec(el.className)?.[0]);
    };
    const bare = [{ label: "", angle: 0 }];
    expect(at([0.25, 0.5, 0.75, 1], bare)).toEqual([
      undefined,
      "@max-[12rem]:hidden",
      undefined,
      "@max-[12rem]:hidden",
    ]);
    // Numbers in place of long names leave a small grid more room.
    expect(at([0.25, 0.5, 0.75, 1])[1]).toBe("@max-[12rem]:hidden");
    // The rings of a scale by area lie closer towards the rim.
    expect(at([0.25, 0.5, 0.75, 1].map(Math.sqrt), bare)[1]).toBe("@max-[16rem]:hidden");
    expect(at([0.95, 1], bare)).toEqual([undefined]);
    expect(at([1], bare)).toEqual([undefined]);
  });

  it("holds the chart's marks in the drawing, and its overlay where a screen reader finds it", () => {
    render(
      <Grid overlay={<button type="button">Open</button>}>
        <path data-testid="mark" />
      </Grid>,
    );
    expect(screen.getByTestId("mark").closest("svg")).toBe(all("svg")[0]);
    expect(screen.getByRole("button", { name: "Open" })).toBeInTheDocument();
  });

  it("draws without axes, without rings and with 366 axes", () => {
    const { rerender } = render(<Grid axes={[]} rings={[]} shape="polygon" />);
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
    const year = Array.from({ length: 366 }, (_, i) => ({ label: i % 30 ? "" : "Jan", angle: i }));
    rerender(<Grid axes={year} />);
    expect(all("spoke")).toHaveLength(366);
  });

  it("merges className last and marks its parts", () => {
    render(<Grid className="max-w-xs" />);
    const root = document.querySelector("[data-slot=radar]");
    expect(root).toHaveClass("max-w-xs");
    expect(root).not.toHaveClass("max-w-md");
    for (const el of root?.querySelectorAll("[class]") ?? []) {
      expect(el).toHaveAttribute("data-slot");
    }
  });

  it("draws the same on a server", () => {
    const { container } = render(<Grid />);
    const host = document.createElement("div");
    host.innerHTML = renderToString(<Grid />);
    expect(host.textContent).toBe(container.textContent);
    expect(host.querySelector("polygon, circle")?.outerHTML).toBe(
      container.querySelector("polygon, circle")?.outerHTML,
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Grid />);
    await expectNoA11yViolations(container);
  });
});
