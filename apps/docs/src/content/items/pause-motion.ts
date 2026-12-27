import type { MotionScopeProps, PauseMotionButtonOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const scopeProps: PropDocs<MotionScopeProps> = {
  children: {
    type: "ReactNode",
    description: "The page, or the part of it that one button stops.",
  },
  paused: {
    type: "boolean",
    description: "Whether everything inside stands still, when you hold that yourself.",
  },
  defaultPaused: {
    type: "boolean",
    default: "false",
    description: "Whether it stands still at first.",
  },
  onPausedChange: {
    type: "(paused: boolean) => void",
    description: "Called when a button in the scope asks for the other state.",
  },
  storageKey: {
    type: "string",
    description:
      "Remembers the answer under this name in the browser, for the next visit and for other open tabs.",
  },
};

const buttonProps: PropDocs<PauseMotionButtonOwnProps> = {
  variant: {
    type: '"ghost" | "outline" | "secondary"',
    default: '"ghost"',
    description: "How much it stands out. outline is for a place over a picture.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"sm"',
    description: "32, 40 or 44px high.",
  },
  iconOnly: {
    type: "boolean",
    default: "false",
    description: "Leaves the words to a tooltip and to screen readers.",
  },
  pauseLabel: {
    type: "string",
    default: '"Pause motion"',
    description: "Its words while all moves.",
  },
  resumeLabel: {
    type: "string",
    default: '"Resume motion"',
    description: "Its words while all stands still.",
  },
};

export default {
  kind: "effect",
  id: "pause-motion",
  title: "Pause Motion",
  description: "One button that stops everything moving on the page, and remembers it.",
  category: "background-effects",
  keywords: [
    "stop animations",
    "pause button",
    "motion toggle",
    "WCAG 2.2.2",
    "reduced motion",
    "autoplay",
  ],
  imports: ["Aurora", "MotionScope", "PauseMotionButton"],
  usage: `export function Page() {
  return (
    <MotionScope storageKey="motion">
      <PauseMotionButton />
      <div className="relative isolate min-h-64 overflow-hidden">
        <Aurora />
      </div>
    </MotionScope>
  );
}`,
  examples: [
    "pause-motion-basic",
    "pause-motion-in-the-footer",
    "pause-motion-icon-only",
    "pause-motion-controlled",
  ],
  picture: { example: "pause-motion-in-the-footer" },
  exampleTitles: {
    "pause-motion-basic": "One button for all that moves",
    "pause-motion-in-the-footer": "Remembered, in the footer",
    "pause-motion-icon-only": "An icon over a background",
    "pause-motion-controlled": "Joined to a switch of your own",
  },
  notes: [
    {
      id: "what-obeys",
      title: "What obeys",
      text: "Every effect of this library that goes round without an end: Aurora, Beams, Border Beam, Glow Border, Marquee, Orbit, Particles, Pulse Ring, Rotating Text, Shimmer Text, Typewriter, Waves and the light in Grid Pattern. A component of yours joins with `useMotionScope`. What happens once, such as something that appears while you scroll, goes on as it is.",
    },
    {
      id: "nested",
      title: "A scope in a scope",
      text: "A button acts on the nearest scope. A paused scope stops those inside it too, and when the reader presses the button of an inner one then, both go on.",
    },
    {
      id: "remembered",
      title: "The first moment",
      text: "A server doesn't know what the browser remembers. With `storageKey` the answer is read as soon as React starts, before anything has moved, because effects wait until they can be seen. The button's words may change in that moment.",
    },
  ],
  props: [
    { component: "MotionScope", rows: scopeProps },
    {
      component: "PauseMotionButton",
      rows: buttonProps,
      inherits: {
        text: "Also takes every prop of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["ghost", "outline", "secondary"],
      size: ["sm", "md", "lg"],
      iconOnly: [false, true],
      state: ["running", "paused"],
    },
  },
  accessibility:
    "What moves by itself for more than five seconds needs a way to stop it (WCAG 2.2.2), and this one button does that for the whole scope. Its words say what a press will do, so it has no `aria-pressed`. Put it before what moves, or in the header and the footer. When the reader has asked their system for reduced motion nothing moves, and the button isn't there.",
  motion: "The sign changes in 150 ms.",
} as const satisfies Item;
