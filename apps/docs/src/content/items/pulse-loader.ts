import type { PulseLoaderOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { loaderRows, loaderStatus } from "../shared/loaders.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<PulseLoaderOwnProps> = {
  variant: {
    type: '"ripple" | "breathe" | "orbit" | "radar"',
    default: '"ripple"',
    description:
      "Rings that spread, a disc that swells and sinks, two points that circle, or a beam that goes round.",
  },
  size: {
    type: '"md" | "lg" | "xl"',
    default: '"lg"',
    description: "24, 40 or 64px. A size class such as size-24 makes room for a larger picture.",
  },
  rings: {
    type: "1 | 2 | 3",
    default: "2",
    description: "How many rings of ripple are on their way at a time.",
  },
  children: {
    type: "ReactNode",
    description:
      "An icon or a picture for the middle, half as wide as the loader. It never moves. Screen readers pass over it, so say what it shows in label.",
  },
  ...loaderRows,
};

export default {
  kind: "component",
  id: "pulse-loader",
  title: "Pulse Loader",
  description: "Rings of light that spread from a point while something is found or connected.",
  category: "feedback",
  keywords: ["ripple", "radar", "calling", "searching", "connecting", "sonar", "orbit", "waiting"],
  imports: ["PulseLoader"],
  usage: 'export function Searching() {\n  return <PulseLoader label="Looking for devices" />;\n}',
  examples: ["pulse-loader-basic", "pulse-loader-calling", "pulse-loader-searching"],
  exampleTitles: {
    "pulse-loader-basic": "Four ways to move",
    "pulse-loader-calling": "Around a person",
    "pulse-loader-searching": "Around an icon",
  },
  notes: [
    {
      id: "middle",
      title: "What stands in the middle",
      text: "An icon fills half of the loader's width, unless it has a size class of its own. A picture takes `size-full` for the same. It is for looking at: a button in there couldn't be found by screen readers.",
      code: '<PulseLoader label="Calling Priya" className="size-24">\n  <Avatar className="size-full">\n    <AvatarFallback>PR</AvatarFallback>\n  </Avatar>\n</PulseLoader>',
    },
    {
      id: "colour",
      title: "Its colour",
      text: "It has the primary colour. Another text colour, such as `text-success` or `text-foreground`, changes the light and an icon in the middle with it.",
    },
  ],
  props: [{ component: "PulseLoader", rows, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["ripple", "breathe", "orbit", "radar"],
      size: ["md", "lg", "xl"],
      rings: [1, 2, 3],
      content: ["empty", "child"],
    },
    except: [
      {
        when: { variant: ["breathe", "orbit", "radar"], rings: [1, 3] },
        why: "Only a ripple has rings to count.",
      },
      {
        when: { size: ["md"], content: ["child"] },
        why: "An icon would be 12px wide there, too small to be recognised.",
      },
    ],
  },
  accessibility: `${loaderStatus} Give it words that fit, such as "Looking for devices". Nothing flashes: a ring starts every 0.8 seconds at most.`,
  motion:
    "A round takes about two seconds. The rings stay within the loader's box, so no parent cuts them off and no page gets a scrollbar for them. It is CSS on transform and opacity alone, which goes on while the page's script is busy. With reduced motion the light stands still: rings round each other, the outer ones fainter.",
} as const satisfies Item;
