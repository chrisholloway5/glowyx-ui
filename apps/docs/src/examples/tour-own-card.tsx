"use client";

import {
  Button,
  Tour,
  TourContent,
  TourDescription,
  TourSkip,
  TourSpotlight,
  type TourStep,
  TourTitle,
  useTour,
} from "glowyx-ui";
import { useState } from "react";

const steps: TourStep[] = [
  {
    id: "scale",
    target: "#tour-scale",
    title: "Weigh first",
    content: "Put the empty bowl on the scale and press this until it says 0.",
    side: "right",
  },
  {
    id: "timer",
    target: "#tour-timer",
    title: "Then the clock",
    content: "It runs on when you leave the page, and rings on your phone.",
    side: "right",
  },
];

function Buttons() {
  const { index, count, next } = useTour();
  return (
    <div className="flex items-center justify-between gap-2 border-border border-t pt-3">
      <TourSkip>Not now</TourSkip>
      <Button size="sm" variant="secondary" onClick={next}>
        {index + 1 < count ? `${index + 1} of ${count}, go on` : "Start baking"}
      </Button>
    </div>
  );
}

export default function TourOwnCard() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
        <Button id="tour-scale" variant="outline" className="rounded-full">
          Set to 0
        </Button>
        <Button id="tour-timer" variant="outline" className="rounded-full">
          Start the clock
        </Button>
      </div>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        How it works
      </Button>
      <Tour steps={steps} open={open} onOpenChange={setOpen}>
        <TourSpotlight className="outline-dashed" />
        <TourContent>
          <TourTitle className="text-base" />
          <TourDescription />
          <Buttons />
        </TourContent>
      </Tour>
    </div>
  );
}
