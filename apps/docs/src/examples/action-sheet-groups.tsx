"use client";

import {
  ActionSheet,
  ActionSheetCancel,
  ActionSheetCheckboxItem,
  ActionSheetContent,
  ActionSheetGroupLabel,
  ActionSheetRadioGroup,
  ActionSheetRadioItem,
  ActionSheetSeparator,
  ActionSheetTrigger,
  Button,
  FileItem,
} from "glowyx-ui";
import { ArrowUpDown } from "lucide-react";
import { useState } from "react";

const things = [
  { name: "Lease 2026.pdf", bytes: 248_000, days: 1 },
  { name: "Photos", bytes: 0, days: 9 },
  { name: "Keys.zip", bytes: 1_200, days: 21 },
  { name: "Walk through the flat.mp4", bytes: 48_200_000, days: 4 },
  { name: "Bills", bytes: 0, days: 2 },
];
const orders = { name: "Name", changed: "Last changed", size: "Size" };
type Order = keyof typeof orders;

const compare: Record<Order, (a: (typeof things)[0], b: (typeof things)[0]) => number> = {
  name: (a, b) => a.name.localeCompare(b.name, "en"),
  changed: (a, b) => a.days - b.days,
  size: (a, b) => b.bytes - a.bytes,
};

export default function ActionSheetGroups() {
  const [order, setOrder] = useState<Order>("name");
  const [foldersFirst, setFoldersFirst] = useState(true);
  const rank = (thing: (typeof things)[0]) => (foldersFirst && thing.bytes === 0 ? 0 : 1);
  const sorted = [...things].sort((a, b) => rank(a) - rank(b) || compare[order](a, b));

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ActionSheet>
        <ActionSheetTrigger render={<Button variant="outline" size="sm" className="self-start" />}>
          <ArrowUpDown /> {orders[order]}
        </ActionSheetTrigger>
        <ActionSheetContent align="start" aria-label="How the files are sorted">
          <ActionSheetRadioGroup value={order} onValueChange={setOrder}>
            <ActionSheetGroupLabel>Sort by</ActionSheetGroupLabel>
            {Object.entries(orders).map(([value, label]) => (
              <ActionSheetRadioItem key={value} value={value}>
                {label}
              </ActionSheetRadioItem>
            ))}
          </ActionSheetRadioGroup>
          <ActionSheetSeparator />
          <ActionSheetCheckboxItem checked={foldersFirst} onCheckedChange={setFoldersFirst}>
            Folders first
          </ActionSheetCheckboxItem>
          <ActionSheetCancel>Done</ActionSheetCancel>
        </ActionSheetContent>
      </ActionSheet>
      <ul className="flex flex-col gap-2">
        {sorted.map(({ name, bytes }) => (
          <FileItem
            key={name}
            name={name}
            render={<li />}
            {...(bytes > 0 ? { bytes } : { type: "inode/directory" })}
          />
        ))}
      </ul>
    </div>
  );
}
