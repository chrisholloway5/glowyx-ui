import type { CSSProperties } from "react";
import { paper } from "@/content/paper";

/**
 * How many times their own size the letters of the name are wide, in the type of the headings. For another name
 * or another type: write a number, look at the front page, and change it until the name fills it.
 */
const WIDE = 4.05;

/** The name of the paper, half in the water. The header says it once more for whoever doesn't see it. */
export function Lettering() {
  return (
    <span
      aria-hidden="true"
      className="name"
      style={{ "--level": paper.level.height, "--wide": WIDE } as CSSProperties}
    >
      <span className="name-above">{paper.name}</span>
      <span className="name-below">{paper.name}</span>
    </span>
  );
}
