import {
  Button,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type responsiveDialog from "../content/items/responsive-dialog.ts";

/** The trigger, named after its window: those of a whole table can't be open at once. */
export default function ResponsiveDialogVariant({
  form,
  size,
}: CombinationOf<typeof responsiveDialog>) {
  const label = form === "sheet" ? "Sheet" : `Dialog, ${size}`;
  return (
    // A query that is true everywhere, or nowhere, shows one form on every screen.
    <ResponsiveDialog breakpoint={form === "sheet" ? "not all" : "all"}>
      <ResponsiveDialogTrigger render={<Button variant="outline" size="sm" />}>
        {label}
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent size={size}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{label}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="text-sm">
          The parts are the same in both forms.
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose render={<Button />}>Done</ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
