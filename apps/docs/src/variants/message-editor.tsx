import { MessageEditor } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type messageEditor from "../content/items/message-editor.ts";

const nothing = () => {};

export default function MessageEditorVariant({
  variant,
  size,
  state,
}: CombinationOf<typeof messageEditor>) {
  return (
    <MessageEditor
      variant={variant}
      size={size}
      loading={state === "saving"}
      error={state === "error" && "You are offline."}
      hint="The answer below will be replaced."
      defaultValue="A day in Porto on foot"
      changed
      autoFocus={false}
      onSave={nothing}
      className="w-80 max-w-full"
    />
  );
}
