"use client";

import {
  Button,
  FloatingCard,
  FloatingCardActions,
  FloatingCardClose,
  FloatingCardDescription,
  FloatingCardMedia,
  FloatingCardTitle,
  ImagePlaceholder,
} from "glowyx-ui";
import { useState } from "react";

export default function FloatingCardNews() {
  const [open, setOpen] = useState(true);

  return (
    <div className="relative flex min-h-96 w-full max-w-2xl items-start rounded-lg border border-border bg-background p-4">
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        What's new
      </Button>
      {/* In an app, leave strategy out: the card then stands in the corner of the window. */}
      <FloatingCard strategy="absolute" open={open} onOpenChange={setOpen}>
        <FloatingCardMedia>
          <ImagePlaceholder tone="brand" kind="map" />
        </FloatingCardMedia>
        <FloatingCardTitle>Routes are on the map</FloatingCardTitle>
        <FloatingCardDescription>
          Plan the day's deliveries and send each driver the way to go.
        </FloatingCardDescription>
        <FloatingCardActions>
          <Button size="sm" onClick={() => setOpen(false)}>
            Plan a route
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
            Later
          </Button>
        </FloatingCardActions>
        <FloatingCardClose />
      </FloatingCard>
    </div>
  );
}
