"use client";

import { Button, type RepeatScope, RepeatScopeDialog } from "glowyx-ui";
import { useState } from "react";

const said = {
  this: "Only 14 January has moved.",
  following: "All from 14 January on have moved.",
  all: "All of them have moved.",
};

export default function EventFormAfterADrag() {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<RepeatScope | null>(null);
  return (
    <div className="flex flex-col items-start gap-3">
      <Button variant="outline" onClick={() => setOpen(true)}>
        Move the lesson by an hour
      </Button>
      <output className="text-muted-foreground text-sm">{scope && said[scope]}</output>
      <RepeatScopeDialog
        open={open}
        onOpenChange={setOpen}
        description="Piano lesson, every week on Thursday"
        onConfirm={setScope}
      />
    </div>
  );
}
