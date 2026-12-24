"use client";

import { Badge, Button, useEventListener } from "glowyx-ui";
import { useState } from "react";

interface Item {
  name: string;
}

function Basket() {
  const [items, setItems] = useState<Item[]>([]);
  // Written out, since nobody else knows this event.
  useEventListener<CustomEvent<Item>>("basket-add", (event) => {
    setItems([...items, event.detail]);
  });
  return (
    <p role="status" className="flex items-center gap-2 text-sm">
      Basket <Badge>{items.length}</Badge>
      <span className="text-muted-foreground">{items.at(-1)?.name}</span>
    </p>
  );
}

// Knows nothing of the basket. It could stand in another part of the page, or in no React at all.
function add(name: string) {
  window.dispatchEvent(new CustomEvent<Item>("basket-add", { detail: { name } }));
}

export default function UseEventListenerCustom() {
  return (
    <div className="flex flex-col gap-4">
      <Basket />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => add("Rye bread")}>
          Add rye bread
        </Button>
        <Button variant="outline" onClick={() => add("Six eggs")}>
          Add six eggs
        </Button>
      </div>
    </div>
  );
}
