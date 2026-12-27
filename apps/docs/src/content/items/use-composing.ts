import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-composing",
  title: "useComposing",
  description: "Tells while a Japanese, Chinese or Korean word is put together, so Enter waits.",
  category: "hooks",
  keywords: ["IME", "input method", "composition", "enter to send", "japanese input", "pinyin"],
  imports: ["useComposing"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Message({ onSend }: { onSend: (text: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { isComposing } = useComposing(ref);

  return (
    <div ref={ref}>
      <input
        aria-label="Message"
        onKeyDown={(event) => {
          // Wrong: if (event.key === "Enter") onSend(event.currentTarget.value);
          if (event.key === "Enter" && !isComposing(event)) onSend(event.currentTarget.value);
        }}
      />
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-composing-basic", "use-composing-chat"],
  exampleTitles: {
    "use-composing-basic": "Say while a word is being put together",
    "use-composing-chat": "A message that Enter sends only when the word is done",
  },
  notes: [
    {
      id: "enter",
      title: "Ask before you act on a key",
      text: "With an input method, Enter first ends the word. A handler that sends on every Enter sends half a sentence. `isComposing(event)` is true for that Enter too.",
    },
    {
      id: "safari",
      title: "Safari",
      text: "It ends composing before the key arrives. The old key code 229 still says that the press belongs to the word, and `isComposing` reads it.",
    },
    {
      id: "hotkeys",
      title: "Shortcuts",
      text: "`useHotkey` leaves composed keys alone by itself. The hook sends nothing and stops nothing.",
    },
  ],
  signature: "useComposing<E extends HTMLElement>(ref: RefObject<E | null>): UseComposingReturn",
  parameters: {
    ref: { type: "RefObject<E | null>", description: "A field, or an element with fields in it." },
  },
  returns: {
    type: "UseComposingReturn",
    description: "The state and the check.",
    rows: {
      composing: {
        type: "boolean",
        description: "true while a word is being put together. false on a server.",
      },
      isComposing: {
        type: "(event: KeyboardEvent | React.KeyboardEvent) => boolean",
        description: "Whether this press belongs to the word, the Enter that ends it too.",
      },
    },
  },
  accessibility:
    "Nothing is drawn and no key is taken. People who write with an input method can end a word with Enter without sending it.",
} as const satisfies Item;
