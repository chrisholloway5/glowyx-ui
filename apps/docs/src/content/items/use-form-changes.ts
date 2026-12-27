import type { UseFormChangesOptions, UseFormChangesReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseFormChangesOptions> = {
  onChange: {
    type: "(changed: readonly string[]) => void",
    description: "Called when a name comes or goes, with all of them.",
  },
};

const rows: PropDocs<UseFormChangesReturn> = {
  changed: {
    type: "readonly string[]",
    description:
      "The names of the fields that differ from what is saved, in the order of the form. A new list only when a name comes or goes, so typing on renders nothing.",
  },
  isChanged: {
    type: "boolean",
    description: "Whether any field differs.",
  },
  keep: {
    type: "(sent?: FormData) => void",
    description:
      "What stands in the form now is what is saved. With the FormData that you sent, that is: what people have typed since then stays a change.",
  },
  restore: {
    type: "() => void",
    description:
      "Puts all fields back to what is saved, as if somebody had typed it, so that controlled fields hear of it.",
  },
};

export default {
  kind: "hook",
  id: "use-form-changes",
  title: "useFormChanges",
  description: "Tells which fields of a form differ from what is saved, without a form library.",
  category: "hooks",
  keywords: [
    "dirty fields",
    "unsaved changes",
    "form dirty state",
    "track form edits",
    "is dirty",
    "undo form edits",
  ],
  imports: ["Button", "Input", "useFormChanges"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function NameForm({ save }: { save: (data: FormData) => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null);
  const { isChanged, keep } = useFormChanges(form);

  return (
    <form
      ref={form}
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        await save(data);
        keep(data);
      }}
    >
      <Input name="name" aria-label="Name" defaultValue="Ada" />
      <Button type="submit" disabled={!isChanged} focusableWhenDisabled>
        Save
      </Button>
    </form>
  );
}`,
  clientUsage: true,
  examples: ["use-form-changes-basic", "use-form-changes-mark"],
  exampleTitles: {
    "use-form-changes-basic": "Save only what has changed",
    "use-form-changes-mark": "A mark on each changed field",
  },
  notes: [
    {
      id: "what-counts",
      title: "What counts as a field",
      text: "What the form would send: a field needs a `name`, may be controlled or not, and may stand elsewhere with a `form` attribute. The select, the switch and the other controls of this library count as well. A field that is disabled keeps the mark it had, so a form that is locked while it saves doesn't look saved. A chosen file can't be put back.",
    },
    {
      id: "values-that-come-later",
      title: "Values that come later",
      text: "What stands in the form when it is first seen is what is saved. When you fill the form from the server after that, call `keep()` in an effect that depends on those values.",
    },
    {
      id: "actions",
      title: "After an action",
      text: "React 19 puts a form back to its `defaultValue` once its `action` has run. Call `keep` with the data that the action gets, and give the fields what was saved as their new `defaultValue`. Without that the old text stands there again, and counts as a change.",
    },
    {
      id: "leaving",
      title: "Before leaving the page",
      text: "Give `isChanged` to `useLeaveGuard`, which asks before the changes are lost. For a bar with both buttons, the question and the message, there is Save Bar.",
    },
  ],
  signature:
    "useFormChanges(ref: RefObject<HTMLFormElement | null>, options?: UseFormChangesOptions): UseFormChangesReturn",
  parameters: {
    ref: {
      type: "RefObject<HTMLFormElement | null>",
      description: "The form. Another one in the same ref begins anew.",
    },
    "options.onChange": options.onChange,
  },
  returns: {
    type: "UseFormChangesReturn",
    description: "What has changed, and what to do with it.",
    rows,
  },
  accessibility:
    "Say in words that something isn't saved, not with a colour alone. A button that is disabled until something changes keeps the focus only with `focusableWhenDisabled`: without it, whoever saves with the keyboard has to begin at the top of the page again.",
} as const satisfies Item;
