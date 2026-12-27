import { KeyValueEditor, type KeyValuePair } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type keyValueEditor from "../content/items/key-value-editor.ts";

const pairs: Record<string, KeyValuePair[]> = {
  empty: [],
  "same name twice": [
    { id: "a", key: "PORT", value: "3000" },
    { id: "b", key: "PORT", value: "4000" },
  ],
  "locked value": [
    { id: "a", key: "PORT", value: "3000" },
    { id: "b", key: "TOKEN", value: "", locked: true },
  ],
  "switched off": [
    { id: "a", key: "PORT", value: "3000" },
    { id: "b", key: "TOKEN", value: "hush-7f3a", secret: true, off: true },
  ],
};
const others: KeyValuePair[] = [
  { id: "a", key: "PORT", value: "3000" },
  { id: "b", key: "TOKEN", value: "hush-7f3a", secret: true },
];

export default function KeyValueEditorVariant({
  state,
  ...look
}: CombinationOf<typeof keyValueEditor>) {
  return (
    <div className="w-md max-w-full">
      <KeyValueEditor
        {...look}
        aria-label={`Variables: ${state}`}
        defaultValue={pairs[state] ?? others}
        switches={state === "switched off"}
        disabled={state === "disabled"}
        readOnly={state === "read-only"}
      />
    </div>
  );
}
