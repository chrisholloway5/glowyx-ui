import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RepeatModeIcon, type RepeatModeIconProps, ShuffleToggleIcon } from "./repeat-mode-icon.js";

const part = (name: string) => document.querySelector(`[data-slot=${name}]`);
const on = "[--glowyx-icon-on:1]";

describe("RepeatModeIcon", () => {
  it("tells its modes apart by the point and the 1", () => {
    const { rerender } = render(<RepeatModeIcon />);
    const look = () => [
      part("repeat-mode-icon")?.classList.contains(on),
      !part("repeat-mode-icon-one")?.classList.contains("opacity-0"),
    ];
    expect(look()).toEqual([false, false]);
    // The point has the strength of --glowyx-icon-on.
    expect(part("repeat-mode-icon-dot")).toHaveClass("opacity-(--glowyx-icon-on)");
    rerender(<RepeatModeIcon mode="all" />);
    expect(look()).toEqual([true, false]);
    rerender(<RepeatModeIcon mode="one" />);
    expect(look()).toEqual([true, true]);
    expect(part("repeat-mode-icon")).toHaveAttribute("data-mode", "one");
  });

  it("keeps its elements and their place from mode to mode", () => {
    const { rerender } = render(<RepeatModeIcon />);
    const parts = () => Array.from(part("repeat-mode-icon")?.querySelectorAll("*") ?? []);
    const [before, arrows] = [
      parts(),
      part("repeat-mode-icon-lines")?.outerHTML.split("</path>")[0],
    ];
    for (const mode of ["all", "one", "off"] as const) {
      rerender(<RepeatModeIcon mode={mode} />);
      expect(parts()).toEqual(before);
      expect(part("repeat-mode-icon-lines")?.outerHTML.split("</path>")[0]).toBe(arrows);
    }
  });

  it("takes a mode it doesn't know as off", () => {
    for (const mode of ["shuffle", "toString", null]) {
      const { unmount } = render(
        <RepeatModeIcon mode={mode as unknown as RepeatModeIconProps["mode"]} />,
      );
      expect(part("repeat-mode-icon")).toHaveAttribute("data-mode", "off");
      expect(part("repeat-mode-icon")).not.toHaveClass(on);
      unmount();
    }
  });
});

describe("ShuffleToggleIcon", () => {
  it("is drawn in either state by the server, and follows its button without `on`", () => {
    expect(renderToString(<ShuffleToggleIcon on />)).toContain(on);
    expect(renderToString(<ShuffleToggleIcon on={false} />)).toContain("[--glowyx-icon-on:0]");
    expect(renderToString(<ShuffleToggleIcon />)).toContain("aria-pressed");
  });
});

describe.each([
  ["repeat-mode-icon", RepeatModeIcon],
  ["shuffle-toggle-icon", ShuffleToggleIcon],
] as const)("the %s", (slot, Icon) => {
  it("stands in the middle without its point", () => {
    const { rerender } = render(<Icon />);
    expect(part(`${slot}-lines`)).not.toHaveClass("[translate:0_1px]");
    rerender(<Icon showDot={false} />);
    expect(part(`${slot}-dot`)).toBeNull();
    expect(part(`${slot}-lines`)).toHaveClass("[translate:0_1px]");
  });

  it("is hidden without a label, and passes props and a ref to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<Icon ref={ref} id="mine" className="text-primary" />);
    expect(ref.current).toBe(part(slot));
    expect(ref.current).toHaveAttribute("id", "mine");
    expect(ref.current).toHaveClass("text-primary");
    expect(ref.current).toHaveAttribute("aria-hidden", "true");
    rerender(<Icon label="Repeat" />);
    expect(part(slot)).toHaveAccessibleName("Repeat");
  });
});
