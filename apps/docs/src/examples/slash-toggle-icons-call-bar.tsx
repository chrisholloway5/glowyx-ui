"use client";

import {
  Button,
  CameraToggleIcon,
  MicToggleIcon,
  ScreenShareToggleIcon,
  SpeakerToggleIcon,
} from "glowyx-ui";
import { useState } from "react";

const controls = [
  { name: "Mute", Icon: MicToggleIcon },
  { name: "Stop video", Icon: CameraToggleIcon },
  { name: "Silence the call", Icon: SpeakerToggleIcon },
  { name: "Pause sharing", Icon: ScreenShareToggleIcon },
];

export default function SlashToggleIconsCallBar() {
  const [pressed, setPressed] = useState(["Mute"]);
  return (
    <fieldset className="relative flex gap-2 rounded-full border border-border bg-card p-2">
      <legend className="sr-only">Call</legend>
      {controls.map(({ name, Icon }) => {
        const off = pressed.includes(name);
        return (
          <Button
            key={name}
            size="icon-lg"
            variant={off ? "destructive" : "secondary"}
            aria-label={name}
            aria-pressed={off}
            onClick={() =>
              setPressed(off ? pressed.filter((other) => other !== name) : [...pressed, name])
            }
          >
            {/* The button is pressed while the thing is off, so the icon turns that round. */}
            <Icon size="md" invert />
          </Button>
        );
      })}
    </fieldset>
  );
}
