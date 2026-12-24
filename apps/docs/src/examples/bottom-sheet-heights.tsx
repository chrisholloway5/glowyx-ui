"use client";

import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetFooter,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
  Button,
} from "glowyx-ui";

const stops = [
  ["Harbour", "08:10"],
  ["Fish market", "08:14"],
  ["Old lighthouse", "08:19"],
  ["Rope walk", "08:23"],
  ["Town hall", "08:27"],
  ["Library", "08:30"],
  ["Botanical garden", "08:35"],
  ["Tram depot", "08:39"],
  ["Hospital", "08:44"],
  ["Mill bridge", "08:48"],
  ["Upper mill", "08:51"],
  ["Orchard road", "08:55"],
  ["Quarry", "08:59"],
  ["Forest edge", "09:04"],
  ["Camp site", "09:08"],
  ["Lake", "09:12"],
];

export default function BottomSheetHeights() {
  return (
    <BottomSheet snapPoints={[1 / 3, 2 / 3, 1]}>
      <BottomSheetTrigger render={<Button variant="outline" />}>Show all stops</BottomSheetTrigger>
      <BottomSheetContent>
        <BottomSheetHeader>
          <BottomSheetTitle>Line 4 to the lake</BottomSheetTitle>
          <BottomSheetDescription>16 stops, about an hour.</BottomSheetDescription>
        </BottomSheetHeader>
        <BottomSheetBody>
          <ol className="divide-y divide-border">
            {stops.map(([name, time]) => (
              <li key={name} className="flex justify-between gap-4 py-3 text-sm">
                {name}
                <span className="text-muted-foreground tabular-nums">{time}</span>
              </li>
            ))}
          </ol>
        </BottomSheetBody>
        <BottomSheetFooter>
          <BottomSheetClose render={<Button />}>Done</BottomSheetClose>
        </BottomSheetFooter>
      </BottomSheetContent>
    </BottomSheet>
  );
}
