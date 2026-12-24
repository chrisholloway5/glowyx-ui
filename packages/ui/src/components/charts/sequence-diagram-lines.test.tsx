import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { Arrow, LifeLines } from "./sequence-diagram-lines.js";

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=sequence-diagram-${name}]`);

it("draws a line for each actor, and bars that begin and end at the arrow's height", () => {
  render(
    <LifeLines
      actors={[
        { id: "a", label: "Ann" },
        { id: "b", label: "Ben" },
      ]}
      bars={[
        { actor: 1, depth: 0, part: "whole" },
        { actor: 1, depth: 1, part: "start" },
        { actor: 0, depth: 0, part: "short" },
      ]}
    />,
  );
  const lines = [...document.querySelectorAll<HTMLElement>("[data-slot$=life-line]")];
  expect(lines.map((line) => line.style.gridColumnStart)).toEqual(["2", "3"]);
  const bars = [...document.querySelectorAll<HTMLElement>("[data-slot$=bar]")];
  expect(bars.map((bar) => [bar.style.gridRow, bar.style.marginInlineStart])).toEqual([
    ["1 / -1", "-5px"],
    ["2", "-1px"],
    ["2", "-5px"],
  ]);
});

it("ends at the edge of a bar, and a lost one before it arrives", () => {
  const props = { bars: [{ actor: 0, depth: 0, part: "end" }], className: "" } as const;
  const { rerender } = render(<Arrow {...props} from={2} to={0} kind="answer" />);
  expect(part("arrow")?.style.marginInlineStart).toBe("5px");
  expect(part("arrow")?.style.marginInlineEnd).toBe("1px");
  expect(part("arrow")?.style.getPropertyValue("--glowyx-sequence-diagram-place")).toBe("2 / 4");
  rerender(<Arrow {...props} from={0} to={2} kind="lost" />);
  expect(part("arrow")?.style.marginInlineEnd).toBe("18%");
  expect(part("arrow")).toHaveAttribute("aria-hidden", "true");
});
