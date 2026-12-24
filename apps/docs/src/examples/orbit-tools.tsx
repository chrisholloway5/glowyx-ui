"use client";

import { Button, Orbit, OrbitItem, OrbitRing } from "glowyx-ui";
import {
  CalendarDays,
  Camera,
  Cloud,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

export default function OrbitTools() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <Orbit paused={paused}>
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground sm:size-14">
          <Sparkles aria-hidden="true" className="size-6 sm:size-7" />
        </span>
        <OrbitRing aria-label="Built in" radius={0.5} reverse itemSize={36}>
          <OrbitItem>
            <Mail aria-label="Mail" />
          </OrbitItem>
          <OrbitItem>
            <CalendarDays aria-label="Calendar" />
          </OrbitItem>
          <OrbitItem>
            <MessageCircle aria-label="Chat" />
          </OrbitItem>
        </OrbitRing>
        <OrbitRing aria-label="Works with" start={36}>
          <OrbitItem>
            <Cloud aria-label="Cloud storage" />
          </OrbitItem>
          <OrbitItem>
            <Camera aria-label="Photos" />
          </OrbitItem>
          <OrbitItem>
            <FileText aria-label="Documents" />
          </OrbitItem>
          <OrbitItem>
            <Music aria-label="Music" />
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
