import { InlineEdit, InlineEditActions, InlineEditInput, InlineEditPreview } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/inline-edit.ts";

export default function InlineEditVariant({
  size,
  lines,
  actions,
  state,
}: CombinationOf<typeof item>) {
  const text = lines === "one" ? "Garden plans" : "Dig out the roots.\nThen set the bench.";
  return (
    <InlineEdit
      label="title"
      size={size}
      className={size === "inherit" ? "w-56 font-semibold text-xl" : "w-56"}
      multiline={lines === "several"}
      defaultValue={state === "empty" ? "" : text}
      placeholder="Add a title"
      defaultEditing={state === "editing"}
      disabled={state === "disabled"}
    >
      <InlineEditPreview />
      <InlineEditInput />
      {actions === "buttons" && <InlineEditActions />}
    </InlineEdit>
  );
}
