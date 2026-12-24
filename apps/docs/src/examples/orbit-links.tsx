"use client";

import { Button, Orbit, OrbitItem, OrbitRing } from "glowyx-ui";
import { Bike, BookOpen, Hammer, Leaf, Palette } from "lucide-react";
import { useState } from "react";

const groups = [
  { name: "Cycling", href: "#cycling", Icon: Bike },
  { name: "Reading", href: "#reading", Icon: BookOpen },
  { name: "Repairs", href: "#repairs", Icon: Hammer },
  { name: "Gardening", href: "#gardening", Icon: Leaf },
  { name: "Painting", href: "#painting", Icon: Palette },
];

export default function OrbitLinks() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <Orbit paused={paused}>
        <div className="max-w-24 text-center sm:max-w-36">
          <p className="font-semibold sm:text-lg">Find your group</p>
          <p className="text-muted-foreground text-sm">Five meet every week</p>
        </div>
        <OrbitRing aria-label="Groups" itemSize={64}>
          {groups.map(({ name, href, Icon }) => (
            <OrbitItem
              key={name}
              className="transition-colors hover:border-primary hover:text-primary"
              render={<a href={href} />}
            >
              <Icon aria-hidden="true" className="size-6" />
              <span className="sr-only">{name}</span>
            </OrbitItem>
          ))}
        </OrbitRing>
      </Orbit>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
