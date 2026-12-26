import type { BackToTopOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<BackToTopOwnProps> = {
  variant: {
    type: '"icon" | "label" | "progress"',
    default: '"icon"',
    description:
      "icon is an arrow, label an arrow with words, progress an arrow in a ring that fills up on the way down.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Its height: 32, 40 or 44px. Under a finger it is always 44px.",
  },
  align: {
    type: '"start" | "center" | "end"',
    default: '"end"',
    description: "At which side it stands.",
  },
  offset: {
    type: "number | string",
    default: "4",
    description: "How far it is from the edges. A number counts quarter rems, as in Stack.",
  },
  showAfter: {
    type: "number",
    default: "1.5",
    description: "How far down it may appear, in screens. On a shorter page it never does.",
  },
  showOn: {
    type: '"scroll-up" | "always"',
    default: '"scroll-up"',
    description:
      "scroll-up waits until people turn round, so that it isn't over what they read. always is there as soon as they are far enough down.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: "The area that scrolls, when it isn't the page. The button goes last in it.",
  },
  focusTarget: {
    type: "RefObject<HTMLElement | null>",
    description:
      "What gets the focus after a press. By default the page's main, else its first h1; with target, the area.",
  },
  label: {
    type: "string",
    default: '"Back to top"',
    description: "Its name, and its words with the variant label.",
  },
};

export default {
  kind: "component",
  id: "back-to-top",
  title: "Back to Top",
  description: "A button that shows up on long pages and brings people back to the start.",
  category: "navigation",
  keywords: ["scroll to top", "go to top", "scroll up", "reading progress", "long page"],
  imports: ["BackToTop"],
  usage:
    "export function Page() {\n  return (\n    <main>\n      <article>Something long to read</article>\n      <BackToTop />\n    </main>\n  );\n}",
  examples: ["back-to-top-basic", "back-to-top-progress", "back-to-top-label"],
  exampleTitles: {
    "back-to-top-basic": "After a turn back",
    "back-to-top-progress": "How far down one is",
    "back-to-top-label": "With words, in a list that grows",
  },
  notes: [
    {
      id: "where-to-put-it",
      title: "Where to put it",
      text: "Last in `main`, or last in the area that scrolls. It takes no room there. It stands at the bottom of the screen for as long as that element does, so it ends above the footer. An element around it with `overflow: hidden` would hold it back, as it does everything sticky; `overflow: clip` doesn't.",
      code: "<main>\n  <Article />\n  <BackToTop />\n</main>\n<footer>…</footer>",
    },
    {
      id: "bars",
      title: "Above other bars",
      text: "A Bottom Nav, and any bar of yours that calls `useEdgeInset`, lifts it by its height.",
    },
    {
      id: "the-focus",
      title: "Where the focus goes",
      text: "To the start of the page as well, so that the next press of Tab goes on from there. Without that the page would jump back down to where the button was.",
    },
  ],
  props: [
    {
      component: "BackToTop",
      rows: { ...rows, render: renderRow, className: classNameRow },
      inherits: renderNote("button"),
    },
  ],
  picture: { example: "back-to-top-progress", end: true },
  variants: {
    axes: {
      variant: ["icon", "label", "progress"],
      size: ["sm", "md", "lg"],
      align: ["start", "center", "end"],
    },
  },
  keyboard: [{ keys: "Enter or Space", action: "Goes to the start, and moves the focus there." }],
  accessibility:
    "A button with a name. While it isn't shown it is hidden from everybody: Tab passes it by and screen readers don't find it. With the focus on it, it stays. main or the area gets the focus without a ring around all of it, and loses its tabindex again when the focus leaves. The ring of progress is only for the eye.",
  motion:
    "It fades in over 150 ms and rises by 8px. The page rides back smoothly; from far down it first jumps to two screens below the start, so that nobody waits through a long blur. A finger, or a wheel turned down, stops the ride. With reduced motion it jumps, and the button comes without a fade.",
  variables: [
    {
      name: "--glowyx-back-to-top-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner.",
    },
    {
      name: "--glowyx-back-to-top-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line that shows how far the page was read.",
      part: "back-to-top-progress",
    },
  ],
} as const satisfies Item;
