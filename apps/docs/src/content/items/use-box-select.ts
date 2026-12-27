import type { UseBoxSelectOptions, UseBoxSelectReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseBoxSelectOptions> = {
  onSelect: {
    type: "(ids: string[], info: { additive: boolean }) => void",
    description:
      "Called with the `data-id` of each item that the box touches, in the order of the page, when that changes. `additive`: Shift, Ctrl or Command was held at the start. A click beside the items says that there are none.",
  },
  onEnd: {
    type: "(info: { canceled: boolean }) => void",
    description:
      "Called at the end. `canceled`: by Escape, for one, so put back what was chosen before.",
  },
  selector: {
    type: "string",
    default: '"[data-id]"',
    description: "Which elements are items. Each one needs a `data-id`.",
  },
  distance: {
    type: "number",
    default: "4",
    description: "How far the pointer goes before it draws, in px. Less than that is a click.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "Whether a box can be drawn. One that is being drawn ends as canceled.",
  },
};

const rows: PropDocs<UseBoxSelectReturn> = {
  rect: {
    type: "BoxSelectRect | null",
    description:
      "`x`, `y`, `width` and `height` for the element that you draw as the box, in px from the top left corner of the area. `null` while there is none.",
  },
  boxProps: {
    type: "object",
    description: "For the area around the items, which needs `position: relative`.",
  },
};

export default {
  kind: "hook",
  id: "use-box-select",
  title: "useBoxSelect",
  description: "Chooses many things by drawing a box around them with the mouse.",
  category: "hooks",
  keywords: [
    "rubber band",
    "marquee selection",
    "drag to select",
    "lasso",
    "box selection",
    "multi select",
  ],
  imports: ["useBoxSelect"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Files({ files }: { files: string[] }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const { rect, boxProps } = useBoxSelect({ onSelect: (ids) => setChosen(ids) });

  return (
    <div {...boxProps} className="relative grid grid-cols-3 gap-6 p-6">
      {files.map((file) => (
        <div key={file} data-id={file} className={chosen.includes(file) ? "bg-accent" : ""}>
          {file}
        </div>
      ))}
      {rect && (
        <div
          className="pointer-events-none absolute border border-primary bg-primary/20"
          style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
        />
      )}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-box-select-basic", "use-box-select-add"],
  exampleTitles: {
    "use-box-select-basic": "Files",
    "use-box-select-add": "Adding with Shift, and going back with Escape",
  },
  notes: [
    {
      id: "begin",
      title: "Where a box begins",
      text: "Beside the items: not on one of them, nor on a button, a link or a field. Leave room between the items, or there is nowhere to begin. A finger scrolls as always, and in some browsers a pen does too, so a box is for a mouse.",
    },
    {
      id: "scrolling",
      title: "An area that scrolls",
      text: "When the pointer comes near the edge, the area scrolls along, or whatever scrolls around it. The items are measured once, at the start. Items that a virtual list hasn't drawn aren't found.",
    },
    {
      id: "many",
      title: "Many items",
      text: "The component with the hook renders at each move of the pointer. Give a long list a component of its own in `memo`, and it renders only when something else is chosen.",
    },
    {
      id: "additive",
      title: "What is chosen is yours",
      text: "The hook tells what the box touches and keeps nothing. To add, join it with what was chosen before the box; for Escape, go back to that. The second example does both.",
    },
  ],
  signature: "useBoxSelect(options: UseBoxSelectOptions): UseBoxSelectReturn",
  parameters: {
    "options.onSelect": options.onSelect,
    "options.onEnd": options.onEnd,
    "options.selector": options.selector,
    "options.distance": options.distance,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "UseBoxSelectReturn",
    description: "The box, and what the area needs.",
    rows,
  },
  accessibility:
    "A box is a shortcut for a mouse. Everything has to be chosen by keyboard and by finger too, as with a checkbox in each item. Say the number in a status region when the box has ended, not at every step.",
  motion: "Nothing moves by itself. The box follows the pointer, so give it no transition.",
} as const satisfies Item;
