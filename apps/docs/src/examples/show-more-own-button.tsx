"use client";

import { Button, ShowMore } from "glowyx-ui";
import { useState } from "react";

export default function ShowMoreOwnButton() {
  const [open, setOpen] = useState(false);
  return (
    <ShowMore
      lines={2}
      open={open}
      onOpenChange={setOpen}
      button={
        <Button variant="secondary" size="sm" className="mt-3 self-start">
          {open ? "Close the terms" : "Read the terms"}
        </Button>
      }
      className="max-w-md text-muted-foreground text-sm"
    >
      You may send anything back within thirty days, as long as it hasn't been used. We pay for the
      way back within the country. From abroad you pay for it yourself, and we return what you paid
      for the goods and for the cheapest way of sending them. The money is with you five working
      days after the parcel has reached us. Things made to your measure can't be sent back, unless
      something is wrong with them.
    </ShowMore>
  );
}
