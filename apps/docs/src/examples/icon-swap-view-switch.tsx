"use client";

import { Button, IconSwap } from "glowyx-ui";
import { LayoutGridIcon, ListIcon } from "lucide-react";
import { useState } from "react";

const plants = ["Fern", "Ivy", "Cactus", "Basil", "Mint", "Aloe"];

export default function IconSwapViewSwitch() {
  const [view, setView] = useState<"list" | "grid">("list");
  const other = view === "list" ? "grid" : "list";
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Plants</h3>
        {/* The icon and the name both say what a press brings. */}
        <Button
          variant="outline"
          size="icon"
          aria-label={`Show as a ${other}`}
          onClick={() => setView(other)}
        >
          <IconSwap
            icons={{ list: <ListIcon />, grid: <LayoutGridIcon /> }}
            value={other}
            effect="slide"
          />
        </Button>
      </div>
      <ul className={view === "list" ? "grid gap-2" : "grid grid-cols-3 gap-2"}>
        {plants.map((plant) => (
          <li key={plant} className="rounded-md bg-muted px-3 py-2 text-sm">
            {plant}
          </li>
        ))}
      </ul>
    </div>
  );
}
