import type { UseEnterToNextOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseEnterToNextOptions> = {
  last: {
    type: '"submit" | "first" | "stay"',
    default: '"submit"',
    description:
      "What Enter does in the last field: send the form as its button does, begin again at the first field, or nothing.",
  },
  onLast: {
    type: "(event: KeyboardEvent) => void",
    description: "Called for Enter in the last field, instead of last.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "Whether Enter goes on.",
  },
};

export default {
  kind: "hook",
  id: "use-enter-to-next",
  title: "useEnterToNext",
  description: "Lets Enter go to the next field, for people who enter numbers all day.",
  category: "hooks",
  keywords: [
    "enter as tab",
    "enter key navigation",
    "next field",
    "data entry",
    "number pad",
    "focus next input",
  ],
  imports: ["Button", "Input", "useEnterToNext"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function MeterForm() {
  const form = useRef<HTMLFormElement>(null);
  useEnterToNext(form);

  return (
    <form ref={form} action="/readings">
      <Input name="meter" aria-label="Meter" />
      <Input name="reading" aria-label="Reading" inputMode="numeric" />
      <Button type="submit">Save</Button>
    </form>
  );
}`,
  clientUsage: true,
  examples: ["use-enter-to-next-basic", "use-enter-to-next-address"],
  exampleTitles: {
    "use-enter-to-next-basic": "A stock count",
    "use-enter-to-next-address": "Fields of all kinds",
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "In tools that people work in all day: a stock count, readings, a cash book. In most other forms people expect Enter to send the form, and nothing should surprise them.",
    },
    {
      id: "own-enter",
      title: "Where Enter keeps its own work",
      text: "In a text of several lines it begins a new line, in an open list it chooses the marked entry, on a button it presses, and on a field for files it opens the dialog. A field that answers Enter itself keeps it when its handler calls `preventDefault`. A checkbox, a radio button and a switch are marked with Space, and Enter goes on from them, as it does from suggestions of which none is marked. With Ctrl, Alt or Command nothing changes. A select opens with Space or the arrows.",
    },
    {
      id: "phones",
      title: "On a phone",
      text: 'The key at the bottom right of a phone\'s keyboard is Enter too. Give the fields `enterKeyHint="next"` and the last one `enterKeyHint="done"`, so that it says what it does.',
    },
  ],
  signature:
    "useEnterToNext(ref: RefObject<HTMLElement | null>, options?: UseEnterToNextOptions): void",
  parameters: {
    ref: {
      type: "RefObject<HTMLElement | null>",
      required: true,
      description: "A form, or anything else with fields in it.",
    },
    "options.last": options.last,
    "options.onLast": options.onLast,
    "options.enabled": options.enabled,
  },
  returns: { type: "void", description: "Nothing." },
  accessibility:
    "Say above the fields that Enter goes on, as it does something else elsewhere. Tab works as ever, and so does the button that sends the form. Shift+Enter goes back.",
} as const satisfies Item;
