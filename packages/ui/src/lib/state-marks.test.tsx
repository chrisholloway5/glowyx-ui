import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { drawnMark, fadedMark, MarksOver } from "./state-marks.js";

describe("drawnMark", () => {
  it("draws the line of the state that has come, and takes back the others unseen", () => {
    expect(drawnMark(true)).toContain("[stroke-dashoffset:0px]");
    expect(drawnMark(true)).not.toContain("opacity-0");
    expect(drawnMark(false)).toContain("[stroke-dashoffset:100px]");
    expect(drawnMark(false)).toContain("opacity-0");
  });

  it("draws the second line once the first is there", () => {
    // Starts and lasts, in ms.
    const times = (classes: string) => /stroke-dashoffset_(\d+)ms_ease-out_(\d+)ms/.exec(classes);
    const [, lasts, starts] = times(drawnMark(true)) ?? [];
    const [, , then] = times(drawnMark(true, true)) ?? [];
    expect(Number(then)).toBeGreaterThan(Number(starts));
    expect(Number(then)).toBeLessThanOrEqual(Number(starts) + Number(lasts));
    expect(drawnMark(false, true)).toBe(drawnMark(false));
  });
});

describe("fadedMark", () => {
  it("is transparent and smaller while its state is away", () => {
    expect(fadedMark(false)).toContain("opacity-0 [scale:0.6]");
    expect(fadedMark(true)).not.toMatch(/opacity-0|\[scale:/);
  });
});

describe("MarksOver", () => {
  it("draws the marks over the drawing, and cuts them out of it with wider lines", () => {
    const { container } = render(
      <svg aria-hidden="true">
        <MarksOver marks={(wider) => <path className="mark" strokeWidth={2 + wider} />}>
          <path className="drawing" />
        </MarksOver>
        <MarksOver marks={() => null}>{null}</MarksOver>
      </svg>,
    );
    const [mask, other] = Array.from(container.querySelectorAll("mask"));
    const drawing = container.querySelector(".drawing")?.parentElement;
    expect(drawing).toHaveAttribute("mask", `url(#${mask?.id})`);
    expect(other?.id).not.toBe(mask?.id);
    const widths = Array.from(container.querySelectorAll(".mark"), (mark) =>
      Number(mark.getAttribute("stroke-width")),
    );
    expect(widths).toEqual([4.5, 2]);
    expect(mask?.querySelector(".mark")).not.toBeNull();
  });
});
