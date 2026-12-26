"use client";

import { Avatar, AvatarFallback, Badge, Button, Input, Tour, type TourStep } from "glowyx-ui";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

const steps: TourStep[] = [
  {
    id: "search",
    target: "#tour-search",
    title: "Find any plant",
    content: "By its name, its bed or the month it flowers in.",
  },
  {
    id: "new",
    target: "#tour-new",
    title: "Add your own",
    content: "A photo is enough to begin with. You can fill in the rest on a rainy day.",
  },
  {
    id: "thirsty",
    target: "#tour-list",
    title: "What needs water",
    content: "The driest come first. The list looks at the weather, so after rain it is short.",
    side: "top",
  },
  {
    id: "team",
    target: "#tour-team",
    title: "Share the work",
    content: "Whoever you invite sees the same list, and what you have watered already.",
  },
];

const plants = [
  { name: "Tomatoes", place: "Greenhouse", days: "Today" },
  { name: "Lavender", place: "South wall", days: "In 3 days" },
];

export default function TourBasic() {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full max-w-md">
      <div className="rounded-xl border border-border">
        <div className="flex items-center gap-2 border-border border-b p-3">
          <Input id="tour-search" type="search" aria-label="Search plants" placeholder="Search" />
          <Button id="tour-new">
            <PlusIcon aria-hidden="true" />
            New
          </Button>
          <Avatar id="tour-team">
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
        </div>
        <ul id="tour-list" className="divide-y divide-border px-4">
          {plants.map(({ name, place, days }) => (
            <li key={name} className="flex items-center justify-between py-3 text-sm">
              <span>
                <span className="block font-medium">{name}</span>
                <span className="text-muted-foreground">{place}</span>
              </span>
              <Badge variant="secondary">{days}</Badge>
            </li>
          ))}
        </ul>
      </div>
      <Button variant="outline" size="sm" className="mt-4" onClick={() => setOpen(true)}>
        Show me around
      </Button>
      <Tour steps={steps} open={open} onOpenChange={setOpen} />
    </div>
  );
}
