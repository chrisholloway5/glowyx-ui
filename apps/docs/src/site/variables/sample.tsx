import type { CSSProperties } from "react";
import type { VariableRow } from "./rows.ts";

/** The curve of an easing in a square of 24: of a cubic-bezier(), or of the even steps of a linear(). */
export function curveOf(value: string): string | undefined {
  const [, kind, list = ""] = /^(cubic-bezier|linear)\(([^)]*)\)$/.exec(value) ?? [];
  const numbers = list.split(",").map(Number);
  if (kind === "cubic-bezier" ? numbers.length !== 4 : numbers.length < 2) return undefined;
  if (numbers.some(Number.isNaN)) return undefined;
  const round = (number: number) => Math.round(number * 100) / 100;
  const at = (x: number, y: number) => `${round(4 + x * 16)} ${round(20 - y * 16)}`;
  if (kind === "linear") {
    return `M${numbers.map((y, i) => at(i / (numbers.length - 1), y)).join("L")}`;
  }
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] = numbers;
  return `M${at(0, 0)}C${at(x1, y1)} ${at(x2, y2)} ${at(1, 1)}`;
}

/** What a variable holds, drawn with the variable itself: it follows the page's theme and mode. Nothing for a bare number. */
export function Sample({ row: [name, type, , light] }: { row: VariableRow }) {
  const value = `var(--${name}, ${light})`;
  const look: Partial<Record<typeof type, CSSProperties>> = {
    color: { background: value },
    gradient: { background: value },
    shadow: { boxShadow: value },
    radius: { borderStartStartRadius: `min(${value}, 1.5rem)` },
    size: { inlineSize: `clamp(1px, ${value}, 100%)` },
    font: { fontFamily: value },
  };
  const curve = type === "ease" ? curveOf(light) : undefined;
  if (curve) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="var-sample" data-type="ease">
        <path d={curve} />
      </svg>
    );
  }
  if (!look[type]) return null;
  return (
    <span aria-hidden="true" className="var-sample" data-type={type}>
      <span style={look[type]}>{type === "font" ? "Ag" : null}</span>
    </span>
  );
}
