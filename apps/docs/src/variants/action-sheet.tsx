import {
  ActionSheet,
  ActionSheetCancel,
  ActionSheetCheckboxItem,
  ActionSheetContent,
  ActionSheetHeader,
  ActionSheetItem,
  ActionSheetTrigger,
  Button,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type actionSheet from "../content/items/action-sheet.ts";

/** The trigger, named after what it opens: sheets would lie over the whole table. */
export default function ActionSheetVariant({
  mode,
  item,
  description,
}: CombinationOf<typeof actionSheet>) {
  const label = [mode, item !== "default" && item, description && "two lines"]
    .filter(Boolean)
    .join(", ");
  const text = description ? "This is what the second line says." : undefined;
  return (
    <ActionSheet forceMode={mode}>
      <ActionSheetTrigger render={<Button variant="outline" size="sm" />}>
        {label}
      </ActionSheetTrigger>
      <ActionSheetContent>
        <ActionSheetHeader>{label}</ActionSheetHeader>
        {item === "checked" ? (
          <ActionSheetCheckboxItem defaultChecked description={text}>
            Show the dates
          </ActionSheetCheckboxItem>
        ) : (
          <ActionSheetItem
            variant={item === "destructive" ? "destructive" : "default"}
            disabled={item === "disabled"}
            description={text}
          >
            Remove from the list
          </ActionSheetItem>
        )}
        <ActionSheetCancel />
      </ActionSheetContent>
    </ActionSheet>
  );
}
