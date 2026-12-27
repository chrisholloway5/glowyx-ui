import {
  TreeSelect,
  TreeSelectContent,
  type TreeSelectOne,
  type TreeSelectSeveral,
  TreeSelectTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/tree-select.ts";

const options = [
  {
    value: "office",
    label: "Office",
    children: [
      { value: "invoices", label: "Invoices" },
      { value: "contracts", label: "Contracts" },
    ],
  },
  { value: "archive", label: "Archive" },
];

export default function TreeSelectVariant({
  size,
  variant,
  display,
  state,
}: CombinationOf<typeof item>) {
  const isEmpty = state === "empty";
  const choice: TreeSelectOne | TreeSelectSeveral =
    display === "chips" || display === "count"
      ? { multiple: true, defaultValue: isEmpty ? [] : ["office", "archive"] }
      : { defaultValue: isEmpty ? null : "invoices" };
  return (
    <div className="w-56">
      <TreeSelect
        {...choice}
        options={options}
        size={size}
        invalid={state === "invalid"}
        readOnly={state === "read-only"}
        disabled={state === "disabled"}
      >
        <TreeSelectTrigger
          aria-label="Folder"
          placeholder="Choose a folder"
          variant={variant}
          display={display === "name" ? undefined : display}
        />
        <TreeSelectContent />
      </TreeSelect>
    </div>
  );
}
