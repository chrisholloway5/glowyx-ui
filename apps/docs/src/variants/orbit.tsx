"use client";

import { Button, Orbit, OrbitItem, OrbitRing } from "glowyx-ui";
import { Camera, Mail, MapPin, Music } from "lucide-react";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type orbit from "../content/items/orbit.ts";

export default function OrbitVariant({ line, depth }: CombinationOf<typeof orbit>) {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-48 flex-col items-center gap-2">
      <Orbit depth={depth === "deep"} paused={paused}>
        <span
          // With depth it is large enough for the items to pass behind it and in front of it.
          className={`flex items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground text-sm ${depth === "deep" ? "size-32" : "size-16"}`}
        >
          Atlas
        </span>
        <OrbitRing aria-label="Works with" line={line} start={45}>
          <OrbitItem>
            <Mail aria-label="Mail" />
          </OrbitItem>
          <OrbitItem>
            <Music aria-label="Music" />
          </OrbitItem>
          <OrbitItem>
            <Camera aria-label="Photos" />
          </OrbitItem>
          <OrbitItem>
            <MapPin aria-label="Maps" />
          </OrbitItem>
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
