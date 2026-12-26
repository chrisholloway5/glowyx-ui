import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { SamplePortrait } from "./sample-portraits.js";

const all = Array.from({ length: 12 }, (_, i) => i + 1);

/** What is drawn, without the names of the gradients, which are another portrait's each time. */
function drawing(seed?: number | string) {
  const { container, unmount } = render(<SamplePortrait seed={seed} />);
  const text = container.querySelector("[data-slot=sample-picture-drawing]")?.innerHTML ?? "";
  unmount();
  return text.replace(/glowyx-picture-[\w-]+?-(sky|halo|shadow|ray)/g, "$1");
}

describe("SamplePortrait", () => {
  it("is twelve people, and begins again after the last", () => {
    expect(new Set(all.map(drawing)).size).toBe(12);
    expect(drawing()).toBe(drawing(1));
    expect(drawing(13)).toBe(drawing(1));
    expect(drawing(0)).toBe(drawing(12));
    expect(drawing(Number.NaN)).toBe(drawing(1));
  });

  it("gives a name the same person each time, and other names others", () => {
    const names = ["Ines Farrow", "Tobias Lindqvist", "Amara Nkemelu", "Jonas Birk", "Mei Tanaka"];
    for (const name of names) expect(drawing(name)).toBe(drawing(name));
    expect(new Set(names.map(drawing)).size).toBeGreaterThan(2);
  });

  it("is hidden, as the name stands beside it, until it gets a label", async () => {
    const { container, rerender } = render(<SamplePortrait />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    rerender(<SamplePortrait label="Ines Farrow at her desk" />);
    expect(screen.getByRole("img", { name: "Ines Farrow at her desk" })).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  it("shows more or less of the person, and leaves the wall out when asked", () => {
    const { container, rerender } = render(<SamplePortrait crop="bust" />);
    const view = () => container.querySelector("[viewBox]")?.getAttribute("viewBox");
    const shapes = () =>
      container.querySelectorAll("[data-slot=sample-picture-drawing] path").length;
    const bust = view();
    const withWall = shapes();
    rerender(<SamplePortrait crop="half" ground="none" />);
    expect(view()).not.toBe(bust);
    expect(shapes()).toBe(withWall - 1);
    // Nothing is drawn that the edge of the picture hides.
    rerender(<SamplePortrait crop="head" ground="none" />);
    expect(shapes()).toBeLessThan(withWall - 1);
  });

  it("puts className last, keeps data-slot and hands on the ref", () => {
    const ref = createRef<SVGSVGElement>();
    render(<SamplePortrait ref={ref} crop="half" className="aspect-square h-24" />);
    expect(ref.current?.dataset.slot).toBe("sample-portrait");
    expect(ref.current?.getAttribute("class")).toContain("aspect-square h-24");
    expect(ref.current?.getAttribute("class")).not.toMatch(/aspect-3|h-full/);
  });

  it("is the same from a server as in the browser", () => {
    const people = [...all, "Ines Farrow", "Ines Farrow"].map((seed, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: the same person stands here twice on purpose
      <SamplePortrait key={i} seed={seed} />
    ));
    const errors: unknown[] = [];
    const container = document.createElement("div");
    container.innerHTML = renderToString(people);
    render(people, {
      container,
      hydrate: true,
      onRecoverableError: (error: unknown) => errors.push(error),
    });
    expect(errors).toEqual([]);
    const ids = Array.from(container.querySelectorAll("defs > *"), ({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
