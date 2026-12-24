"use client";

import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  BottomSheetTitle,
  Button,
} from "glowyx-ui";
import { MapPin } from "lucide-react";
import { useState } from "react";

const places = [
  {
    name: "Harbour baths",
    at: "start-[6%] top-[36%]",
    about: "Open until eight, 4 minutes on foot",
    text: "A wooden deck with two pools in the sea, one of them heated. Bring a towel, or borrow one at the door for a deposit. The sauna is for everybody on weekdays and by booking at weekends.",
  },
  {
    name: "Glass garden",
    at: "end-[6%] top-[12%]",
    about: "Open until five, 11 minutes on foot",
    text: "Three old greenhouses with ferns, cacti and a very large lemon tree. There is coffee in the smallest of them. On Thursdays the gardeners take you round and answer questions.",
  },
  {
    name: "Night market",
    at: "end-[14%] top-[64%]",
    about: "From six, 15 minutes on foot",
    text: "Forty stalls under the railway bridge, most of them with food. It is loud and smoky and closes when everything has been eaten, which is rarely after eleven.",
  },
];

export default function BottomSheetOverAMap() {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState(places[0]);
  return (
    <>
      <div className="relative h-72 w-full max-w-xl overflow-hidden rounded-xl border border-border bg-muted">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 200"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full stroke-background"
          fill="none"
          strokeWidth="7"
        >
          <path d="M-10 60 C 90 40 150 120 410 90 M80 -10 C 100 80 60 140 130 210 M250 -10 L 280 210 M-10 160 L 410 150" />
        </svg>
        {places.map((each) => (
          <Button
            key={each.name}
            size="sm"
            variant={open && each === place ? "default" : "outline"}
            aria-pressed={open && each === place}
            className={`absolute h-auto min-h-8 max-w-[88%] whitespace-normal py-1 ${each.at}`}
            onClick={() => {
              setPlace(each);
              setOpen(true);
            }}
          >
            <MapPin aria-hidden="true" />
            {each.name}
          </Button>
        ))}
      </div>
      <BottomSheet open={open} onOpenChange={setOpen} modal={false} snapPoints={["6rem", 1]}>
        <BottomSheetContent>
          <BottomSheetHeader>
            <BottomSheetTitle>{place?.name}</BottomSheetTitle>
            <BottomSheetDescription>{place?.about}</BottomSheetDescription>
          </BottomSheetHeader>
          <BottomSheetBody className="flex flex-col items-start gap-4 text-sm leading-relaxed">
            <p>{place?.text}</p>
            <BottomSheetClose render={<Button variant="outline" />}>
              Back to the map
            </BottomSheetClose>
          </BottomSheetBody>
        </BottomSheetContent>
      </BottomSheet>
    </>
  );
}
