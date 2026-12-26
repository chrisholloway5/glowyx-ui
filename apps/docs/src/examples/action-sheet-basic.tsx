import {
  ActionSheet,
  ActionSheetCancel,
  ActionSheetContent,
  ActionSheetItem,
  ActionSheetSeparator,
  ActionSheetTrigger,
  Button,
} from "glowyx-ui";
import { Pencil, Share, Trash2 } from "lucide-react";

export default function ActionSheetBasic() {
  return (
    <ActionSheet>
      <ActionSheetTrigger render={<Button variant="outline" />}>Options</ActionSheetTrigger>
      <ActionSheetContent>
        <ActionSheetItem icon={<Share />}>Share</ActionSheetItem>
        <ActionSheetItem icon={<Pencil />}>Rename</ActionSheetItem>
        <ActionSheetSeparator />
        <ActionSheetItem icon={<Trash2 />} variant="destructive">
          Delete
        </ActionSheetItem>
        <ActionSheetCancel />
      </ActionSheetContent>
    </ActionSheet>
  );
}
