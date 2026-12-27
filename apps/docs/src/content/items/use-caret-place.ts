import type { UseCaretPlaceReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseCaretPlaceReturn> = {
  getRect: {
    type: "(at?: number) => DOMRect | null",
    description:
      "Where the caret stands in the window: a box without a width, as high as the letters. In an input or a textarea at asks for the place before that letter instead. null when there is no caret in it, in a password, and in an input that nobody writes in.",
  },
  anchor: {
    type: "{ getBoundingClientRect: () => DOMRect; contextElement: Element | undefined }",
    description:
      "For the anchor of a popover, which then opens at the caret, or at the field while the caret isn't in it.",
  },
};

export default {
  kind: "hook",
  id: "use-caret-place",
  title: "useCaretPlace",
  description: "Tells where the caret stands on the screen, to open a list right there.",
  category: "hooks",
  keywords: [
    "caret position",
    "cursor coordinates",
    "autocomplete at caret",
    "slash commands",
    "mention menu",
    "textarea",
    "contenteditable",
  ],
  imports: ["Popover", "PopoverContent", "useCaretPlace"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Note() {
  const field = useRef<HTMLTextAreaElement>(null);
  const { anchor } = useCaretPlace(field);
  const [open, setOpen] = useState(false);

  return (
    <>
      <textarea
        ref={field}
        aria-label="Note"
        onChange={(event) => setOpen(event.target.value.endsWith("/"))}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverContent anchor={anchor} initialFocus={false}>
          Heading, list or quote
        </PopoverContent>
      </Popover>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-caret-place-basic", "use-caret-place-follow"],
  exampleTitles: {
    "use-caret-place-basic": "Commands at the caret",
    "use-caret-place-follow": "A hint that goes along",
  },
  notes: [
    {
      id: "when-to-ask",
      title: "When to ask",
      text: "It measures when it is called and keeps nothing, so nothing renders while people type. Ask in an event or an effect: in `onChange` the field already has the new text, in `onKeyDown` it doesn't yet. `onSelect` tells of every move of the caret, with the arrows and the pointer too.",
    },
    {
      id: "stay-at-a-letter",
      title: "A list that stays where it began",
      text: "For a list that stays at the `/` or the `@` while people type on, keep the index of that letter and ask for its place.",
      code: "<PopoverContent\n  anchor={{ getBoundingClientRect: () => getRect(start) ?? new DOMRect() }}\n/>",
    },
    {
      id: "how-it-measures",
      title: "How it measures",
      text: "A browser says where the caret of an editor is, and nothing about that of a field. So the text of the field is laid out once more, in a box that is as wide, and is gone again before anything is painted. A password isn't, and a date or a color has no caret: there `getRect` gives `null`, and the anchor is the whole field. In a text of many thousand letters each call takes a few milliseconds.",
    },
  ],
  signature: "useCaretPlace(ref: RefObject<HTMLElement | null>): UseCaretPlaceReturn",
  parameters: {
    ref: {
      type: "RefObject<HTMLElement | null>",
      required: true,
      description: "An input, a textarea, or an element with contenteditable.",
    },
  },
  returns: {
    type: "UseCaretPlaceReturn",
    description: "What to ask, the same in every render.",
    rows,
  },
  accessibility:
    "Nothing is rendered. A list at the caret leaves the focus in the field: say with aria-controls which list it is and with aria-activedescendant which entry is chosen, let the arrows and Enter work, and close it with Escape.",
} as const satisfies Item;
