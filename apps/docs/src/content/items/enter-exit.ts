import type { EnterExitOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const enterExitProps: PropDocs<EnterExitOwnProps> = {
  show: {
    type: "boolean",
    required: true,
    description: "Whether it should be there.",
  },
  variant: {
    type: '"fade" | "rise" | "drop" | "zoom" | "slide" | "blur"',
    default: '"rise"',
    description:
      "How it comes and goes, always with a fade: up from below, down from above, from a little smaller, from the start of the line, or out of a blur.",
  },
  duration: {
    type: "number",
    default: "0.2",
    description: "Seconds to come in. To leave takes three quarters of it.",
  },
  delay: {
    type: "number",
    default: "0",
    description: "Seconds to wait before it comes in. It never waits to leave.",
  },
  appear: {
    type: "boolean",
    default: "false",
    description:
      "Also comes in when it is there from the first render. Not on a page from a server, which shows it already.",
  },
  keepMounted: {
    type: "boolean",
    default: "false",
    description:
      "Leaves it on the page once it has gone, hidden, so that what is in it keeps its state.",
  },
  onExited: {
    type: "() => void",
    description: "Called once it has gone.",
  },
};

export default {
  kind: "effect",
  id: "enter-exit",
  title: "Enter and Exit",
  description:
    "Lets something come in softly, and leave softly before it is taken out of the page.",
  category: "interactive-effects",
  keywords: [
    "exit animation",
    "animate presence",
    "mount",
    "unmount",
    "fade in",
    "fade out",
    "transition",
  ],
  imports: ["EnterExit"],
  usage:
    'export function Saved({ saved }: { saved: boolean }) {\n  return (\n    <div role="status">\n      <EnterExit show={saved}>Your changes are saved.</EnterExit>\n    </div>\n  );\n}',
  notes: [
    {
      id: "last-words",
      title: "What it shows while it leaves",
      text: "The words it showed last. So you can write `<EnterExit show={error !== null}>{error}</EnterExit>`: the error is gone from your state at once, and stays readable until the box has left. What you change in it while `show` is false is drawn when it comes back.",
    },
    {
      id: "turning-round",
      title: "Back on the way out",
      text: "When `show` changes on the way, it turns round from where it is, and nothing starts anew. The element is a `div` with a transition of its own. Give your own transitions to an element inside it, or yours and its would stand in each other's way.",
    },
    {
      id: "room",
      title: "The room it takes",
      text: "What is below moves at once when it comes, and again when it has gone. Put it in an Auto Height to let that room open and close smoothly.",
    },
    {
      id: "others",
      title: "Enter and Exit, or another one",
      text: "For lists there is Smooth List, and for something that shows when people scroll to it `useReveal`. Dialog, Popover and Toast come and go softly by themselves. For a movement of your own, take `useEnterExit`, which this one is built on.",
    },
  ],
  examples: ["enter-exit-message", "enter-exit-bar", "enter-exit-keep"],
  exampleTitles: {
    "enter-exit-message": "A note that people can close",
    "enter-exit-bar": "A bar while something is chosen",
    "enter-exit-keep": "What was typed stays",
  },
  props: [{ component: "EnterExit", rows: enterExitProps, inherits: renderNote("div") }],
  panel: {
    controls: {
      EnterExit: { duration: { range: [0, 2, 0.1] }, delay: { range: [0, 2, 0.1] } },
    },
  },
  variants: {
    axes: { variant: ["fade", "rise", "drop", "zoom", "slide", "blur"] },
  },
  accessibility:
    'It says nothing by itself. A message that has to be heard goes into an element with `role="status"` that is there before, as in the usage above. On its way out it is `inert` and hidden from screen readers. If somebody closes it with a button inside it from the keyboard, the focus goes on to what follows, unless you move it yourself.',
  motion:
    "Only opacity, place, size and blur change, so nothing is laid out again on the way. With reduced motion it is a short fade without any movement.",
  variables: [
    {
      name: "--glowyx-enter-exit-distance",
      default: "8px",
      description: "How far from its place it begins with `rise`, `drop` and `slide`.",
      part: ">div",
    },
    {
      name: "--glowyx-enter-exit-duration",
      type: "time",
      default: "0.2s",
      description:
        "How long it takes to come in; the duration prop comes before it. To leave takes three quarters of it.",
      part: ">div",
    },
  ],
} as const satisfies Item;
