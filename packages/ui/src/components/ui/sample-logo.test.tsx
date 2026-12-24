import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { SampleLogo, SampleMark, sampleLogos } from "./sample-logo.js";

const mark = () => document.querySelector("[data-slot=sample-mark]") as SVGSVGElement;
const shape = () => document.querySelector("[data-slot=sample-mark-main]")?.getAttribute("d");

/** What a mark draws, by its props. */
function drawn(props: Parameters<typeof SampleMark>[0]) {
  const { unmount } = render(<SampleMark {...props} />);
  const found = shape();
  unmount();
  return found;
}

describe("SampleMark", () => {
  it("draws sixteen different marks, and the first for a number it doesn't have", () => {
    const all = Array.from({ length: 16 }, (_, index) => drawn({ mark: index + 1 }));
    expect(new Set(all).size).toBe(16);
    expect(all).not.toContain(undefined);
    for (const wrong of [0, 99, -1, 1.5, Number.NaN]) expect(drawn({ mark: wrong })).toBe(all[0]);
    expect(drawn({})).toBe(all[0]);
  });

  it("picks the same mark for the same seed each time, and reaches all of them", () => {
    expect(drawn({ seed: "Harbour" })).toBe(drawn({ seed: "Harbour" }));
    expect(drawn({ seed: "Harbour", mark: 3 })).toBe(drawn({ mark: 3 }));
    const seeds = Array.from({ length: 200 }, (_, index) => drawn({ seed: `firm ${index}` }));
    expect(new Set(seeds).size).toBe(16);
  });

  it("is hidden unless it has a label", async () => {
    const { container, rerender } = render(<SampleMark mark={2} />);
    expect(mark()).toHaveAttribute("aria-hidden", "true");
    rerender(<SampleMark mark={2} label="Pellingrove" />);
    expect(screen.getByRole("img", { name: "Pellingrove" })).toBe(mark());
    await expectNoA11yViolations(container);
  });
});

describe("SampleLogo", () => {
  it("has its name as text, and hides the mark", async () => {
    const { container } = render(<SampleLogo name="Osterfen" />);
    expect(container).toHaveTextContent(/^Osterfen$/);
    expect(screen.queryByRole("img")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("takes its mark from the name until it is told another", () => {
    render(<SampleLogo name="Osterfen" />);
    expect(shape()).toBe(drawn({ seed: "Osterfen" }));
    document.body.replaceChildren();
    render(<SampleLogo name="Osterfen" mark={5} />);
    expect(shape()).toBe(drawn({ mark: 5 }));
  });

  it.each(["sans", "serif", "mono", "wide"] as const)(
    "has a line high enough for its letters in %s, since what sticks out is cut off",
    (typeface) => {
      render(<SampleLogo name="Osterfen" typeface={typeface} size="lg" />);
      // A font size after it would take it out again.
      expect(screen.getByText("Osterfen")).toHaveClass("leading-normal", "truncate");
    },
  );

  it("draws no mark in the layout word", () => {
    render(<SampleLogo name="Osterfen" layout="word" />);
    expect(mark()).toBeNull();
  });

  it("paints the mark alone in the tone color, and all of it grey in muted", () => {
    const { container, rerender } = render(<SampleLogo name="Osterfen" mark={1} tone="color" />);
    const name = () => container.querySelector("[data-slot=sample-logo-name]");
    expect(mark().innerHTML).toContain("--glow-1");
    expect(name()?.className).not.toContain("glow");
    rerender(<SampleLogo name="Osterfen" mark={1} tone="muted" />);
    expect(container.firstElementChild).toHaveClass("text-muted-foreground");
    expect(mark().innerHTML).not.toContain("--glow");
  });

  it("passes on props, classes and a ref", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<SampleLogo ref={ref} name="Osterfen" id="firm" className="gap-4" />);
    expect(ref.current).toHaveAttribute("id", "firm");
    expect(ref.current).toHaveClass("gap-4");
    expect(ref.current).not.toHaveClass("gap-2");
  });

  it("renders on a server", () => {
    expect(renderToString(<SampleLogo name="Osterfen" />)).toContain("Osterfen");
  });
});

it("sampleLogos has sixteen firms, each with a name and a mark of its own", () => {
  expect(new Set(sampleLogos.map(({ name }) => name)).size).toBe(16);
  expect(sampleLogos.map(({ mark }) => mark)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
  expect(new Set(sampleLogos.map(({ kind }) => kind))).toEqual(new Set(["company", "tool"]));
});
