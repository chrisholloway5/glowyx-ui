import { Button, Tour } from "glowyx-ui";
import { useId, useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type tour from "../content/items/tour.ts";

/** The button that begins it, named after what it shows: tours would lie over the whole table. */
export default function TourVariant({ progress, overlay, step, size }: CombinationOf<typeof tour>) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const target = step === "targeted" ? () => document.getElementById(id) : undefined;
  return (
    <>
      <Button id={id} variant="outline" size="sm" onClick={() => setOpen(true)}>
        {[progress, overlay, step, size].join(", ")}
      </Button>
      <Tour
        steps={["One", "Two", "Three"].map((title) => ({
          id: title,
          target,
          title,
          content: "What there is to know about it.",
        }))}
        defaultStep="Two"
        open={open}
        onOpenChange={setOpen}
        progress={progress}
        overlay={overlay}
        size={size}
      />
    </>
  );
}
