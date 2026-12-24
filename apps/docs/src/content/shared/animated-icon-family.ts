import type { AnimatedIconOwnProps } from "glowyx-ui";
import type { PropDocs } from "../types.ts";
import { stateIconRows } from "./state-icon.ts";

/** What the entries of the ready-made animated icons say in the same words. */

/** The props that every icon of such a family takes: those of Animated Icon without its drawing. */
export const animatedIconRows: PropDocs<Omit<AnimatedIconOwnProps, "parts" | "mirror">> = {
  size: stateIconRows.size,
  weight: stateIconRows.weight,
  look: {
    type: '"line" | "duotone"',
    default: '"line"',
    description: "duotone tints the closed shapes with 18% of the icon's colour.",
  },
  trigger: {
    type: '"hover" | "view" | "none"',
    default: '"hover"',
    description:
      "What plays it: a pointer or the keyboard's focus on the button or link around it, coming on screen for the first time, or only playKey and actionsRef.",
  },
  repeat: {
    type: 'number | "infinite"',
    default: "1",
    description:
      "How many times it plays in a row. infinite goes on while the pointer or the focus stays, and without one of them until stop(). Off screen and in a hidden tab it rests.",
  },
  rest: { type: "number", default: "0.6", description: "Seconds between two repetitions." },
  speed: {
    type: "number",
    default: "1",
    description: "2 plays twice as fast. 0 plays nothing.",
  },
  playKey: {
    type: "unknown",
    description: "Plays the icon each time this value changes. Not when the page opens.",
  },
  actionsRef: {
    type: "Ref<{ play: () => void; stop: () => void }>",
    description:
      "Receives two functions to play the icon from your own code. stop() lets the movement under way end.",
  },
  label: stateIconRows.label,
};
