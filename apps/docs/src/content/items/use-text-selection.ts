import type { UseTextSelectionOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTextSelectionOptions> = {
  minLength: {
    type: "number",
    default: "1",
    description:
      "A selection of fewer characters than this is ignored. Spaces alone never count, whatever this is.",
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
  description: "The text selected inside an element, and the place where a bar can float over it.",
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
  imports: ["Button", "Popover", "PopoverContent", "PopoverTrigger", "useTextSelection"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Quote() {
  const words = useRef<HTMLDivElement>(null);
  const selection = useTextSelection(words);

  return (
    <div ref={words}>
      <p>Some words that somebody may want to quote.</p>
      {selection && (
        <Popover open>
          <PopoverContent anchor={selection.anchor} side="top">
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
    "use-text-selection-comment": "A bar with two actions in a Popover",
  },
  notes: [
    {
      id: "editor",
      title: "For an editor, use Rich Text Editor",
      text: "It keeps its own selection and draws its own bar over it, and knows about marks and lists. This hook is for ordinary text on a page.",
    },
    {
      id: "fields",
      title: "Text in a field is not seen",
      text: "A selection inside an `Input` or a `Textarea` is the field's own: the browser draws its own carets and menu over it, and the hook answers `null`.",
    },
    {
      id: "press",
      title: "A button in the bar clears the selection",
      text: "Some browsers clear the selection on `pointerdown`, before the click arrives, so the bar would go away under the finger. The hook keeps the last selection until the press is over. In your own bar, call `event.preventDefault()` on `pointerdown` as well, so the selection stays for the click.",
    },
    {
      id: "touch",
      title: "On a phone the system draws its own menu",
      text: "iOS and Android put a menu of their own over the words, so a bar above them is hidden. Place the bar beneath the selection on small screens, or open it from a button of your own.",
    },
    {
      id: "keyboard",
      title: "Selecting with the keyboard",
      text: "Shift and the arrows select too, and the hook waits for a rest of 300 ms before it answers. The bar is only reachable if you move the focus to it yourself, with a shortcut you tell people about. Offer the same actions somewhere fixed as well, so that nobody needs the bar.",
    },
    {
      id: "anchor",
      title: "The anchor follows the page",
      text: "`anchor.getBoundingClientRect()` is read when it is asked for, never stored, so the bar stays over the words while the page scrolls. The rectangle is that of the end where the selection stopped, on its last line.",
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
      "The selected words, their place, the range itself and a clear function. null while nothing in the element is selected, and on a server.",
  },
  accessibility:
    "Selecting also works with Shift and the arrows, so the bar must be reachable: move the focus to it with a shortcut that you tell people about, not by itself. Offer the same actions somewhere fixed as well.",
} as const satisfies Item;
