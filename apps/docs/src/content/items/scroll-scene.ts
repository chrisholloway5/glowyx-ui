import type { ScrollSceneOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const sceneProps: PropDocs<ScrollSceneOwnProps> = {
  length: {
    type: "number",
    default: "2",
    description:
      "How long the stage is held, in screen heights that people scroll. 0 makes it a plain section.",
  },
  onProgress: {
    type: "(progress: number) => void",
    description:
      "Called with a number from 0 to 1: once at the start, then once a frame at most, when it has changed. For a canvas, a film or a chart. CSS needs only `--scene`.",
  },
  phases: {
    type: "number",
    description:
      "Cuts the way into so many equal phases. The stage says which one it is in `data-phase`, from 1.",
  },
  onPhaseChange: {
    type: "(phase: number) => void",
    description: "Called with the phase, from 1: once at the start, then when another begins.",
  },
  rest: {
    type: "number",
    default: "1",
    description:
      "The progress that is shown when nothing may move, on the server and on paper, from 0 to 1.",
  },
  align: {
    type: '"center" | "start"',
    default: '"center"',
    description: "Where the content stands on the stage, from top to bottom.",
  },
  top: {
    type: "number",
    default: "the room that bars at the top have asked for",
    description:
      "Room for a bar above the stage, in px. By default it is `--glowyx-sticky-top` or `--glowyx-inset-top`, which App Shell and useEdgeInset write, or none.",
  },
};

const sectionNote = {
  ...renderNote("div"),
  text: "Also takes any section attribute, and ScrollSceneStage any div attribute. More on render in",
};

export default {
  kind: "effect",
  id: "scroll-scene",
  title: "Scroll Scene",
  description: "Holds a stage on the screen while scrolling moves what is on it.",
  category: "interactive-effects",
  keywords: [
    "scrollytelling",
    "pinned section",
    "sticky scroll",
    "scroll animation",
    "scroll pin",
    "product reveal",
    "scroll progress",
  ],
  imports: ["ScrollScene", "ScrollSceneStage"],
  usage:
    'export function Opening() {\n  return (\n    <ScrollScene aria-labelledby="opening">\n      <ScrollSceneStage>\n        <h2 id="opening" style={{ scale: "calc(0.6 + var(--scene) * 0.4)" }}>\n          The harbour wakes up\n        </h2>\n      </ScrollSceneStage>\n    </ScrollScene>\n  );\n}',
  notes: [
    {
      id: "moving-things",
      title: "Moving what is on the stage",
      text: "`--scene` goes from 0 to 1, and any CSS inside the stage can count with it. Move things with `opacity`, `scale`, `translate` and `clip-path`: they cost no new layout. For something that happens in the second half only, count from there and hold it to 0 and 1.",
      code: '<p style={{ opacity: "clamp(0, (var(--scene) - 0.5) * 4, 1)" }}>And then the boats leave.</p>',
    },
    {
      id: "rest",
      title: "What stands there when nothing moves",
      text: "With reduced motion, without a script, on paper, and when the content is higher than the screen, there is no long way to scroll: the section shows `rest`. It also has `data-flat`, for styles of your own, except where no script can set it. So everything people need has to be readable at that one moment. Things that take turns in the same place aren't. Show them together and let `data-phase` say which one stands out, as in the second example.",
    },
    {
      id: "nothing-sticks",
      title: "If the stage isn't held",
      text: "CSS holds nothing inside an element with `overflow: hidden`. The scene then stays a plain section, so that it doesn't leave an empty stretch of page. Use `overflow: clip` on that element instead, which cuts off in the same way and lets things stick.",
    },
    {
      id: "panel",
      title: "In a box that scrolls",
      text: "The scene fills the window, or the box it scrolls in, as here. If your page has a bar at the top that writes `--glowyx-inset-top`, set `--glowyx-sticky-top` to `0px` on the box: the bar isn't in it.",
    },
    {
      id: "focus",
      title: "Links and buttons on the stage",
      text: "Put `data-phase-at` with a progress from 0 to 1 on a control that shows late, or on something around it. If somebody comes to it with the Tab key, the page scrolls to that moment. Without it they would be on a button they can't see.",
      code: '<Button data-phase-at={0.8} style={{ opacity: "clamp(0, (var(--scene) - 0.6) * 5, 1)" }}>\n  Book a crossing\n</Button>',
    },
  ],
  examples: [
    "scroll-scene-title",
    "scroll-scene-phases",
    "scroll-scene-chart",
    "scroll-scene-phone",
  ],
  picture: { end: true },
  exampleTitles: {
    "scroll-scene-title": "A headline that makes room for a picture",
    "scroll-scene-phases": "Three steps in turn",
    "scroll-scene-chart": "A chart that is drawn",
    "scroll-scene-phone": "A phone that turns to face you",
  },
  props: [{ component: "ScrollScene", rows: sceneProps, inherits: sectionNote }],
  // Where it is on its way is no prop, and the other props change how it moves, not how it looks.
  variants: { axes: { align: ["center", "start"] } },
  accessibility:
    "It is a section with everything in it in reading order, whatever moves. Name it with `aria-labelledby` or `aria-label`. The page scrolls as it always does, by wheel, finger, keys and scroll bar: nothing is taken over or slowed down. Two or three screens are enough for one scene, because people who want to get past it have to scroll all of them.",
  motion:
    "Things move only while people scroll, and as far as they scroll. With reduced motion nothing is held and `rest` is shown, at once when the setting changes. The stage is measured once a frame at most, and never while it is off the screen.",
} as const satisfies Item;
