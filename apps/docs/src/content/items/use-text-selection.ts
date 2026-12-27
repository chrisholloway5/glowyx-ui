import type { UseTextSelectionOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTextSelectionOptions> = {
  minLength: {
    type: "number",
    default: "1",
    description:
      "A selection of fewer characters than this is ignored. Spaces at its ends don't count.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "false listens to nothing and answers null.",
  },
};

export default {
  kind: "hook",
  id: "use-text-selection",
  title: "useTextSelection",
  description: "The text somebody has selected inside an element, and where it stands.",
  category: "hooks",
  keywords: [
    "text selection",
    "selection",
    "quote",
    "comment on selection",
    "floating toolbar",
    "getSelection",
    "selectionchange",
    "highlight words",
  ],
  imports: ["Button", "Popover", "PopoverContent", "useTextSelection"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Quote() {
  const words = useRef<HTMLDivElement>(null);
  const selection = useTextSelection(words);

  return (
    <div ref={words}>
      <p>Some words that somebody may want to quote.</p>
      {selection && (
        <Popover open>
          <PopoverContent
            anchor={selection.anchor}
            side="bottom"
            size="auto"
            sideOffset={12}
            className="in-data-anchor-hidden:invisible"
            initialFocus={false}
            aria-label="Selected text"
          >
            <Button size="sm" onClick={() => selection.clear()}>
              Quote
            </Button>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-text-selection-basic", "use-text-selection-comment"],
  exampleTitles: {
    "use-text-selection-basic": "Quote selected words",
    "use-text-selection-comment": "Two actions, and the same ones below the text",
  },
  notes: [
    {
      id: "ready-made",
      title: "For a bar that is ready made, use Ask Selection",
      text: "It has the bar, the shortcut that leads to it and the words for screen readers. This hook is for a bar of your own. An editor such as Rich Text Editor has its own too.",
    },
    {
      id: "popover",
      title: "Give the Popover `initialFocus={false}`",
      text: "It would take the focus as soon as somebody has selected a word. Give it an `aria-label` as well, since it has no title.",
    },
    {
      id: "press",
      title: "A press on the bar",
      text: "In some browsers a press on a button takes the selection away before the click arrives. The hook looks again only after the click, so `selection` still has the words in your `onClick`. To keep them marked on the page too, call `event.preventDefault()` in the bar's `onMouseDown`.",
    },
    {
      id: "scroll",
      title: "Words that scroll out of view",
      text: 'The bar goes along when the page or a box round the words scrolls. With `className="in-data-anchor-hidden:invisible"` on the PopoverContent it isn\'t seen while the words are out of view, and comes back with them.',
    },
    {
      id: "fields",
      title: "Text in a field isn't seen",
      text: "A selection in an `Input` or a `Textarea` is the field's own, and the hook answers `null`. The same happens when somebody goes into a field in your bar: keep the words in a state of your own before you show one.",
    },
    {
      id: "touch",
      title: "On a phone the system draws its own menu",
      text: 'It mostly stands above the words, so put your bar below them with `side="bottom"`, and with `sideOffset={12}` clear of the handles that people drag.',
    },
  ],
  signature:
    "useTextSelection(ref: RefObject<HTMLElement | null>, options?: UseTextSelectionOptions): TextSelection | null",
  parameters: {
    ref: {
      type: "RefObject<HTMLElement | null>",
      description: "The element around the words. Only a selection inside it counts.",
    },
    "options.minLength": options.minLength,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "TextSelection | null",
    description:
      "`text`, `anchor` for a PopoverContent, the `range` and `clear()`. The anchor is the last line of the selection and is measured each time it is asked for. null while nothing in the element is selected, and on a server.",
  },
  accessibility:
    "People select with Shift and the arrow keys too, and the hook answers once the keys have rested for 300 ms. They need a way to the bar: a shortcut that you tell them about, or the same actions in a place that is always there. Never move the focus to the bar by itself.",
} as const satisfies Item;
