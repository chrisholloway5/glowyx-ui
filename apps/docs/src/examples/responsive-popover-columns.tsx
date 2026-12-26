"use client";

import {
  Button,
  Label,
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverClose,
  ResponsivePopoverContent,
  ResponsivePopoverDescription,
  ResponsivePopoverFooter,
  ResponsivePopoverHeader,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
  Switch,
} from "glowyx-ui";
import { Columns3Icon } from "lucide-react";
import { useState } from "react";

const columns = ["Order number", "Customer", "Total", "Ordered on", "Sent on"];

export default function ResponsivePopoverColumns() {
  const [shown, setShown] = useState(["Order number", "Customer", "Total"]);
  return (
    <ResponsivePopover>
      <ResponsivePopoverTrigger render={<Button variant="outline" />}>
        <Columns3Icon aria-hidden="true" />
        <span>
          {shown.length} of {columns.length} columns
        </span>
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent arrow>
        <ResponsivePopoverHeader>
          <ResponsivePopoverTitle>Columns</ResponsivePopoverTitle>
          <ResponsivePopoverDescription>The table changes at once.</ResponsivePopoverDescription>
        </ResponsivePopoverHeader>
        <ResponsivePopoverBody>
          {columns.map((column) => (
            <Label
              key={column}
              className="flex items-center justify-between gap-4 py-1.5 font-normal in-data-[mode=sheet]:min-h-12 in-data-[mode=sheet]:text-base"
            >
              {column}
              <Switch
                checked={shown.includes(column)}
                onCheckedChange={(on) =>
                  setShown(columns.filter((each) => (each === column ? on : shown.includes(each))))
                }
              />
            </Label>
          ))}
        </ResponsivePopoverBody>
        <ResponsivePopoverFooter sheetOnly>
          <ResponsivePopoverClose render={<Button />}>Done</ResponsivePopoverClose>
        </ResponsivePopoverFooter>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
