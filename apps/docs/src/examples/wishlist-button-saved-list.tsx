"use client";

import { WishlistButton } from "glowyx-ui";
import { useState } from "react";

const goods = [
  { id: "lamp", name: "Paper lamp", price: "€59" },
  { id: "blanket", name: "Wool blanket", price: "€120" },
  { id: "jug", name: "Glass jug", price: "€32" },
];

export default function WishlistButtonSavedList() {
  // What was taken off stays in its row until the page is left, so that a slip costs nothing.
  const [gone, setGone] = useState<readonly string[]>([]);

  return (
    <ul className="w-full max-w-sm divide-y divide-border">
      {goods.map(({ id, name, price }) => {
        const saved = !gone.includes(id);
        return (
          <li key={id} className="flex min-h-16 items-center gap-3 py-2 text-sm">
            <span className="min-w-0 flex-1">
              <span className={saved ? "block font-medium" : "block text-muted-foreground"}>
                {name}
              </span>
              <span className="block text-muted-foreground">
                {saved ? price : "Taken off. Press the heart to keep it."}
              </span>
            </span>
            <WishlistButton
              itemName={name}
              saved={saved}
              onSavedChange={(next) =>
                setGone((now) => (next ? now.filter((each) => each !== id) : [...now, id]))
              }
            />
          </li>
        );
      })}
    </ul>
  );
}
