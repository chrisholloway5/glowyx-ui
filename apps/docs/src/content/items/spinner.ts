import type { SpinnerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const spinnerProps: PropDocs<SpinnerOwnProps> = {
  label: {
    type: "string",
    default: '"Loading"',
    description: 'Text a screen reader reads for the spinner. Default "Loading".',
  },
};

export default {
  kind: "component",
  id: "spinner",
  title: "Spinner",
  description: "A spinning mark that says something is loading.",
  category: "feedback",
  keywords: ["loader", "loading", "busy", "activity indicator"],
  imports: ["Spinner"],
  usage: "export function Loading() {\n  return <Spinner />;\n}",
  examples: ["spinner-basic"],
  props: [{ component: "Spinner", rows: spinnerProps, inherits: renderNote("span") }],
  // It has one look, in the size and colour of the text.
  variants: null,
  accessibility:
    'It has role status and holds the hidden text "Loading", which screen readers read (set label to change it). Next to text that already says so, pass aria-hidden.',
  motion: "It spins; with reduced motion it holds still.",
} as const satisfies Item;
