import {
  Button,
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverClose,
  ResponsivePopoverContent,
  ResponsivePopoverFooter,
  ResponsivePopoverHeader,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type responsivePopover from "../content/items/responsive-popover.ts";

/** The trigger, named after its window: a sheet would lie over the whole table. */
export default function ResponsivePopoverVariant({
  form,
  size,
  arrow,
}: CombinationOf<typeof responsivePopover>) {
  const label = form === "sheet" ? "Sheet" : `Popover, ${size}${arrow === "with" ? ", arrow" : ""}`;
  return (
    // A query that is true everywhere, or nowhere, shows one form on every screen.
    <ResponsivePopover breakpoint={form === "sheet" ? "not all" : "all"}>
      <ResponsivePopoverTrigger render={<Button variant="outline" size="sm" />}>
        {label}
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent size={size} arrow={arrow === "with"}>
        <ResponsivePopoverHeader>
          <ResponsivePopoverTitle>{label}</ResponsivePopoverTitle>
        </ResponsivePopoverHeader>
        <ResponsivePopoverBody className="text-sm">
          The parts are the same in both forms.
        </ResponsivePopoverBody>
        <ResponsivePopoverFooter sheetOnly>
          <ResponsivePopoverClose render={<Button />}>Done</ResponsivePopoverClose>
        </ResponsivePopoverFooter>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
