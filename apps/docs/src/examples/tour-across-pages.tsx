"use client";

import { Button, Switch, Tour, type TourStep } from "glowyx-ui";
import { useState } from "react";

type Page = "Orders" | "Settings";

export default function TourAcrossPages() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<Page>("Orders");

  // In an app, `before` calls the router. The tour waits until the target of the step is on the new page.
  const steps: TourStep[] = [
    {
      id: "orders",
      target: "#tour-orders",
      title: "Every order in one place",
      content: "New ones come in at the top, with a sound if you like.",
      before: () => setPage("Orders"),
    },
    {
      id: "pause",
      target: "#tour-pause",
      title: "Close for the holidays",
      content: "This is on another page. Your shop stays online, and nobody can order.",
      side: "top",
      before: () => setPage("Settings"),
    },
  ];

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="rounded-xl border border-border">
        <nav aria-label="Shop" className="flex gap-1 border-border border-b p-2">
          {(["Orders", "Settings"] as const).map((name) => (
            <Button
              key={name}
              variant={name === page ? "secondary" : "ghost"}
              size="sm"
              aria-current={name === page ? "page" : undefined}
              onClick={() => setPage(name)}
            >
              {name}
            </Button>
          ))}
        </nav>
        <div className="min-h-28 p-4 text-sm">
          {page === "Orders" ? (
            <ul id="tour-orders" className="flex flex-col gap-2">
              <li>1042: two loaves, Mrs Okafor</li>
              <li>1041: rolls for twelve, Hotel Linde</li>
            </ul>
          ) : (
            // biome-ignore lint/a11y/noLabelWithoutControl: the Switch in it is one
            <label id="tour-pause" className="flex items-center justify-between gap-4">
              Pause the shop
              <Switch />
            </label>
          )}
        </div>
      </div>
      <Button variant="outline" size="sm" className="self-start" onClick={() => setOpen(true)}>
        Take the tour
      </Button>
      <Tour steps={steps} open={open} onOpenChange={setOpen} />
    </div>
  );
}
