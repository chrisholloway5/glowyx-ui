import type { LoadingOverlayOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<LoadingOverlayOwnProps> = {
  loading: { type: "boolean", description: "Whether what is inside is working. Required." },
  label: {
    type: "string",
    default: '"Loading"',
    description: "What it is doing. Screen readers say it as the veil appears.",
  },
  doneLabel: {
    type: "string",
    description: "What screen readers say once loading is over. Set it only if the work went well.",
  },
  variant: {
    type: '"veil" | "blur" | "clear"',
    default: '"veil"',
    description: "What lies over the content: a pale veil, a veil with a blur, or nothing.",
  },
  indicator: {
    type: '"spinner" | "bar" | ReactNode',
    default: '"spinner"',
    description:
      "A spinner in the middle, a bar along the top, or a node of yours, such as a LoadingOverlayIndicator.",
  },
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Shows the label beside the spinner.",
  },
  delay: {
    type: "number",
    default: "200",
    description:
      "How long it works before anything shows, in milliseconds. The content is out of use from the start.",
  },
  minimum: {
    type: "number",
    default: "400",
    description:
      "How long the veil then stays at least, in milliseconds, so that it doesn't flicker.",
  },
  slowAfter: {
    type: "number",
    default: "10000",
    description: "After how long slowLabel shows under the indicator, in milliseconds.",
  },
  slowLabel: {
    type: "string | null",
    default: '"This is taking longer than usual"',
    description: "Says that it is still working. Pass null for none.",
  },
  scope: {
    type: '"element" | "page"',
    default: '"element"',
    description: "page covers the whole window, for a payment or a sign-out.",
  },
  block: {
    type: "boolean",
    default: "true",
    description:
      "Keeps clicks, keys and screen readers out of the content for the time. With false it can still be used, under the veil.",
  },
};

export default {
  kind: "component",
  id: "loading-overlay",
  title: "Loading Overlay",
  description: "Covers one part of a page while it works, and keeps clicks and keys out.",
  category: "feedback",
  keywords: ["block ui", "busy", "loading mask", "saving", "spinner overlay", "please wait"],
  imports: ["Input", "LoadingOverlay"],
  usage:
    'export function Address({ saving }: { saving: boolean }) {\n  return (\n    <LoadingOverlay loading={saving} label="Saving">\n      <Input aria-label="Street" />\n    </LoadingOverlay>\n  );\n}',
  examples: [
    "loading-overlay-basic",
    "loading-overlay-table",
    "loading-overlay-with-cancel",
    "loading-overlay-form",
  ],
  picture: { press: "Send it on Fridays", after: 900 },
  exampleTitles: {
    "loading-overlay-basic": "A card that saves",
    "loading-overlay-table": "In view in a long table",
    "loading-overlay-with-cancel": "A button that stops the work",
    "loading-overlay-form": "A bar, and the focus returns to the field",
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "For something that is there already and mustn't change while it is saved, sorted or sent. For content that comes for the first time use Skeleton, which shows its shape. For one button that works, `loading` on the Button is enough.",
    },
    {
      id: "layout",
      title: "In your layout",
      text: "The children lie in the wrapper as if nothing stood between them, so its `flex`, `grid` and `gap` reach them. Without a wrapper more, let another element be it:",
      code: "<LoadingOverlay loading={saving} render={<Card />}>\n  <CardHeader>…</CardHeader>\n  <CardContent>…</CardContent>\n</LoadingOverlay>",
    },
    {
      id: "failed",
      title: "When the work fails",
      text: "The content is as it was, and the focus is back where it was. Say what went wrong with a Toast or an Alert, and pass no `doneLabel` then.",
      code: '<LoadingOverlay loading={saving} doneLabel={error ? undefined : "Saved"}>\n  …\n</LoadingOverlay>',
    },
    {
      id: "page",
      title: "Over the whole page",
      text: 'With `scope="page"` the veil covers the window, but only what is inside is out of use for the keyboard. So put it round the whole app, and not round the button that signs out.',
      code: '<LoadingOverlay loading={leaving} scope="page" label="Signing out" showLabel>\n  <App />\n</LoadingOverlay>',
    },
    {
      id: "nested",
      title: "One inside another",
      text: "Only the outermost that works draws a veil.",
    },
  ],
  props: [
    {
      component: "LoadingOverlay",
      rows: { ...rows, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    {
      component: "LoadingOverlayIndicator",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      variant: ["veil", "blur", "clear"],
      indicator: ["spinner", "spinner with label", "bar"],
    },
  },
  accessibility:
    "The content is inert and has aria-busy, so neither a pointer nor Tab nor a screen reader reaches it. What had the focus is remembered: the wrapper has it for the time, and then it goes back, unless people have moved on. If the element is gone, the wrapper keeps it. The label, slowLabel and doneLabel are each said once, politely. Of something quicker than the delay only doneLabel is said. A button in the indicator can be used, and is the next stop of Tab.",
  motion:
    "The veil fades in over 150 ms. With reduced motion it is there at once, the spinner stands still and the bar has stripes.",
  variables: [
    {
      name: "--glowyx-loading-overlay-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.75)",
      description: "The corner of the card with the words.",
      part: "loading-overlay-spinner",
    },
  ],
} as const satisfies Item;
