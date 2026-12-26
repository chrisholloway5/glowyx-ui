import type { ViewSwapOwnProps, ViewSwapPanelOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const viewSwapProps: PropDocs<ViewSwapOwnProps> = {
  value: {
    type: "string | number",
    required: true,
    description: "The value of the panel that shows.",
  },
  order: {
    type: "readonly (string | number)[]",
    default: "the order of the panels",
    description:
      "The values in their order, which says what is forward and what is back. Give it when the panels stand inside components of yours.",
  },
  variant: {
    type: '"slide" | "fade" | "rise" | "zoom"',
    default: '"slide"',
    description:
      "How one goes and the other comes: along the line, in place, upwards, or as through a door. Each with a fade, and all but fade the other way round when it goes back.",
  },
  direction: {
    type: '"auto" | "forward" | "back"',
    default: '"auto"',
    description:
      "Which way it goes. auto works it out from the order; the others are for when you know better, as after the browser's back button.",
  },
  duration: {
    type: "number",
    default: "0.25",
    description: "Seconds that a change takes.",
  },
  height: {
    type: '"auto" | "tallest"',
    default: '"auto"',
    description:
      "auto goes smoothly to the height of the new view. tallest is always as high as the highest one, so that nothing below ever moves: for that every view is on the page.",
  },
  onSettled: {
    type: "(value: string | number) => void",
    description: "Called with the value that shows, once the view before it has gone.",
  },
};

const viewSwapPanelProps: PropDocs<ViewSwapPanelOwnProps> = {
  value: { type: "string | number", required: true, description: "Names the view." },
  keepMounted: {
    type: "boolean",
    default: "false",
    description:
      "Leaves it on the page while another one shows, hidden, so that what is in it keeps its state.",
  },
};

export default {
  kind: "effect",
  id: "view-swap",
  title: "View Swap",
  description: "Changes one view for another with a sense of forward and back.",
  category: "interactive-effects",
  keywords: [
    "page transition",
    "step transition",
    "wizard",
    "multi-step form",
    "slide between views",
    "onboarding",
    "animated tabs",
    "animate presence",
  ],
  imports: ["Button", "ViewSwap", "ViewSwapPanel"],
  clientUsage: true,
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function Signup() {\n  const [step, setStep] = useState("name");\n  return (\n    <div>\n      <ViewSwap value={step}>\n        <ViewSwapPanel value="name">What is your name?</ViewSwapPanel>\n        <ViewSwapPanel value="city">Where do you live?</ViewSwapPanel>\n      </ViewSwap>\n      <Button onClick={() => setStep("city")}>Next</Button>\n    </div>\n  );\n}',
  notes: [
    {
      id: "what-chooses",
      title: "What chooses the view",
      text: "View Swap holds the views only. What sets `value` is yours: a Stepper, a Segmented Control, a pair of buttons, the address of the page. For tabs take Tabs, which shows and hides its panels by itself and gives them the roles that tabs need.",
    },
    {
      id: "fast",
      title: "Fast presses",
      text: "Only the newest view and the one before it are ever to be seen. When people go back while a view is still leaving, the same two turn round where they are.",
    },
    {
      id: "state",
      title: "What people typed",
      text: "A view that has gone is taken off the page, and what was typed in it with it. Give its panel `keepMounted`, or keep the values in your own state. Fields in a hidden panel are still sent with the form around them, so check each view before the next one comes: a message beside a hidden field reaches nobody.",
    },
    {
      id: "long-views",
      title: "Long views, and views that load",
      text: "The page stays where it is scrolled to. When a view is longer than the screen and its Next button stands at its end, scroll to the start of the new one yourself. The height goes smoothly from one view to the other, and what loads later in a view makes the box higher at once: give its placeholder about the size of what comes. Put a Suspense inside the panel, not around View Swap, where it would hide the view that people are in, and their focus with it.",
    },
    {
      id: "sides",
      title: "Shadows at the sides",
      text: 'While it slides, the box cuts off what stands out at its sides, or a page and a dialog would get a scrollbar for that moment. When the views have wide shadows, give them room: `className="-mx-4 px-4"`.',
    },
  ],
  examples: ["view-swap-steps", "view-swap-choice", "view-swap-tallest"],
  exampleTitles: {
    "view-swap-steps": "Steps that keep what was typed",
    "view-swap-choice": "Views that a Segmented Control chooses",
    "view-swap-tallest": "Always as high as the highest",
  },
  props: [
    { component: "ViewSwap", rows: viewSwapProps, inherits: renderNote("div") },
    { component: "ViewSwapPanel", rows: viewSwapPanelProps, inherits: renderNote("div") },
  ],
  panel: {
    controls: { ViewSwap: { duration: { range: [0, 2, 0.05] } } },
  },
  variants: { axes: { variant: ["slide", "fade", "rise", "zoom"] } },
  accessibility:
    'A press on a button outside leaves the focus where it is, and View Swap announces nothing. Say what has changed in a line of your own with `role="status"`, such as Step 2 of 3 in the first example. If the focus was inside the view that leaves, or in a list that opened from it, the new panel gets it, so a screen reader reads on from its start. Begin each view with a heading. The view that leaves is `inert` and hidden from screen readers at once.',
  motion:
    "Opacity, place and size change, and the height of the box. With reduced motion one view takes the place of the other at once.",
  variables: [
    {
      name: "--glowyx-view-swap-distance",
      default: "24px",
      description:
        "How far from its place a view begins with `slide`. With `rise` it is half of that.",
      part: "card-content>div",
    },
  ],
} as const satisfies Item;
