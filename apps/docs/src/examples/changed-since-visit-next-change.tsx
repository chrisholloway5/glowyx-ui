"use client";

import { Button, ChangedBar, ChangedPart, ChangedSinceVisit } from "glowyx-ui";
import { useState } from "react";

export default function ChangedSinceVisitNextChange() {
  const [price, setPrice] = useState<string | null>(null);
  return (
    <ChangedSinceVisit
      lastVisit="2026-04-28T09:00:00Z"
      seenAfter="press"
      className="w-full max-w-md ps-2"
    >
      <ChangedBar />
      <ChangedPart id="notes" label="Notes" changedAt="2026-05-03T10:00:00Z" by="Mia Larsen">
        <p className="m-0">Deliver to the side door.</p>
      </ChangedPart>
      <ChangedPart id="price" label="Price" changedAt={price} by="Ben Okafor">
        <p className="m-0">{price ? "£49.00" : "£45.00"} a month</p>
      </ChangedPart>
      <Button
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => setPrice(new Date().toISOString())}
      >
        Ben changes the price
      </Button>
    </ChangedSinceVisit>
  );
}
