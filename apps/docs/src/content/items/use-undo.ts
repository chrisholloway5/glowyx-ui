import type { UndoSetOptions, UseUndoOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseUndoOptions> = {
  limit: {
    type: "number",
    default: "100",
    description: "The most steps that are kept. The oldest go first.",
  },
  groupWithin: {
    type: "number",
    default: "500",
    description:
      "How long after a change another one of the same group still belongs to its step, in milliseconds.",
  },
};

const change: PropDocs<UndoSetOptions> = {
  group: {
    type: "string",
    description:
      "Changes with the same name that follow each other within groupWithin are one step.",
  },
  skip: {
    type: "boolean",
    default: "false",
    description: "Shows the value without making a step, as a preview.",
  },
};

export default {
  kind: "hook",
  id: "use-undo",
  title: "useUndo",
  description: "State with undo and redo, in steps that a person would call one step.",
  category: "hooks",
  keywords: ["undo", "redo", "history", "time travel", "editor", "revert", "ctrl z"],
  imports: ["Button", "Input", "useUndo"],
  usage: `export function Title() {
  const { value, set, undo, redo, canUndo, canRedo } = useUndo("Untitled");

  return (
    <>
      <Input
        aria-label="Title"
        value={value}
        onValueChange={(next) => set(next, { group: "title" })}
      />
      <Button disabled={!canUndo} focusableWhenDisabled onClick={undo}>
        Undo
      </Button>
      <Button disabled={!canRedo} focusableWhenDisabled onClick={redo}>
        Redo
      </Button>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-undo-basic", "use-undo-group"],
  exampleTitles: {
    "use-undo-basic": "A drawing, with buttons and keys",
    "use-undo-group": "Typing counts as one step",
  },
  notes: [
    {
      id: "steps",
      title: "What is one step",
      text: "Each `set` is one, unless you say otherwise. Give changes that belong together the same `group`, such as the letters typed in one field: they are one step until somebody pauses for longer than `groupWithin`. A change to an equal value makes none.",
      code: 'set({ ...value, title }, { group: "title" });',
    },
    {
      id: "preview",
      title: "While something is dragged",
      text: "With `skip` the value changes and no step is made. The next `set` without it makes one, which leads back to where the preview began. To call it off, `undo`, or set the old value with `skip` again: what could be redone is still there.",
      code: `onMove: (place) => set(place, { skip: true }),
onEnd: () => set((now) => now),`,
    },
    {
      id: "new-objects",
      title: "Make new objects",
      text: "The values are kept, not copied, so an object that is changed in place changes in the past too. In development plain objects and lists are frozen on their first level, and such a change throws where it is made.",
    },
    {
      id: "keys",
      title: "Keys",
      text: "None are bound. `useHotkey` does it, and leaves `mod+z` alone in a text field, where the browser's own undo has to work. With `repeat`, holding the keys steps back one by one.",
      code: `useHotkey("mod+z", undo, { repeat: true });
useHotkey("mod+shift+z", redo, { repeat: true });`,
    },
    {
      id: "reset",
      title: "Another document",
      text: "`reset(value)` begins anew and forgets all steps. Nothing is kept over a reload.",
    },
  ],
  signature: "useUndo<T>(initial: T | (() => T), options?: UseUndoOptions): UseUndoReturn<T>",
  parameters: {
    initial: {
      type: "T | (() => T)",
      description: "The first value, or a function that makes it. Read once.",
    },
    "options.limit": options.limit,
    "options.groupWithin": options.groupWithin,
  },
  returns: {
    type: "UseUndoReturn<T>",
    description: "The value and its history. The functions are the same in every render.",
    rows: {
      value: { type: "T", description: "The value now, a preview included." },
      set: {
        type: "(next: T | ((now: T) => T), options?: UndoSetOptions) => void",
        description: "Changes the value. A change after an undo drops what could be redone.",
      },
      "set options.group": change.group,
      "set options.skip": change.skip,
      undo: { type: "() => void", description: "One step back. Without one it does nothing." },
      redo: { type: "() => void", description: "One step forward again." },
      canUndo: { type: "boolean", description: "Whether there is something to undo." },
      canRedo: { type: "boolean", description: "Whether there is something to redo." },
      undoSteps: { type: "number", description: "How many steps lead back." },
      redoSteps: { type: "number", description: "How many steps lead forward." },
      reset: {
        type: "(value: T) => void",
        description: "Begins anew with this value and forgets all steps.",
      },
    },
  },
  accessibility:
    "Offer buttons beside the keys, and give them `focusableWhenDisabled`, or the focus is lost at the last step. If what was undone isn't in view, say it with `useAnnounce`.",
} as const satisfies Item;
