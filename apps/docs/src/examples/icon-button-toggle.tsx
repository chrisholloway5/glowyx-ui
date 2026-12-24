"use client";

import { IconToggle } from "glowyx-ui";
import { MicOff, Star, VideoOff } from "lucide-react";
import { useState } from "react";

export default function IconButtonToggle() {
  const [muted, setMuted] = useState(true);
  return (
    <div className="flex gap-2">
      <IconToggle label="Mute" pressed={muted} onPressedChange={setMuted}>
        <MicOff />
      </IconToggle>
      <IconToggle label="Hide my camera">
        <VideoOff />
      </IconToggle>
      <IconToggle label="Favourite" variant="outline">
        <Star />
      </IconToggle>
    </div>
  );
}
