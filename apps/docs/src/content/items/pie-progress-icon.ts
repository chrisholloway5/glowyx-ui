import type { PieProgressIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const pieProgressIconProps: PropDocs<PieProgressIconOwnProps> = {
  value: {
    type: "number",
    default: "0",
    description:
      "How much is done, from 0 to 1. The disc is full only at 1, and then has a tick in it.",
  },
  steps: {
    type: "number",
    description:
      "Shows so many equal parts, from 2 to 8, and counts only whole ones. Left out, or any other number, the disc fills evenly.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "pie-progress-icon",
  title: "Pie Progress Icon",
  description: "A disc that fills like a cake with what is done, at the size of text.",
  category: "icons",
  keywords: ["progress", "pie", "percent", "steps", "subtasks", "checklist", "completion"],
  imports: ["PieProgressIcon"],
  usage:
    'export function Subtasks({ done, all }: { done: number; all: number }) {\n  return (\n    <p className="flex items-center gap-2">\n      <PieProgressIcon value={done / all} />\n      {done} of {all} done\n    </p>\n  );\n}',
  examples: [
    "pie-progress-icon-basic",
    "pie-progress-icon-steps",
    "pie-progress-icon-projects",
    "pie-progress-icon-ends",
  ],
  exampleTitles: {
    "pie-progress-icon-ends": "The first and the last bit",
    "pie-progress-icon-projects": "In a list of projects",
    "pie-progress-icon-steps": "In equal parts",
  },
  notes: [
    {
      id: "nearly",
      title: "Nearly nothing and nearly all",
      text: "From the first bit on a sliver shows, and until `value` is 1 a gap stays, so 99.6 % doesn't pass for done at a glance. A `value` that isn't there yet, or not a number, is drawn as 0.",
    },
    {
      id: "parts",
      title: "Whole parts",
      text: "With `steps` the disc is cut into equal parts, and those not done yet show faintly. A part counts once all of it is done: with four of them, 0.7 fills two. Only the first is there from the start, so that the disc doesn't look untouched. More than 8 parts can't be told apart at this size.",
    },
    {
      id: "which",
      title: "Which one to use",
      text: "Where nobody knows how much there is, or where work can fail, use Task Status Icon. Its ring has the same size, so both can stand in one list. For something people wait for, such as an upload, use Progress or Circular Progress, which tell screen readers how far it is.",
    },
  ],
  props: [{ component: "PieProgressIcon", rows: pieProgressIconProps, inherits: svgNote }],
  variants: {
    axes: {
      value: ["0", "25", "50", "75", "done"],
      steps: ["none", "4"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [
      {
        when: { value: ["done"], steps: ["4"] },
        why: "All done, the parts have closed, and every disc looks the same.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers, so put how much is done in words beside it. Where it stands alone, say it in label: "3 of 4 done". It needs no colour: at the end it has a tick.',
  motion:
    "The edge sweeps to the new value within 200 ms. At the end the disc closes, grows into the line around it, and the tick draws itself, in 400 ms. Nothing plays when the page opens. With reduced motion every change is there at once.",
} as const satisfies Item;
