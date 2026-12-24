"use client";

import { Button, LockToggleIcon, PhoneToggleIcon, Toggle } from "glowyx-ui";
import { useState } from "react";

export default function OpenCloseIconsCall() {
  const [calling, setCalling] = useState(false);
  const [locked, setLocked] = useState(true);
  return (
    <div className="flex items-center gap-3">
      {/* The name says what a press does, so the button isn't a pressed one. */}
      <Button
        size="icon-lg"
        className="rounded-full"
        variant={calling ? "destructive" : "default"}
        aria-label={calling ? "End the call" : "Call Ines"}
        onClick={() => setCalling(!calling)}
      >
        <PhoneToggleIcon on={calling} size="md" />
      </Button>
      {/* Pressed is locked, and the icon's `on` is open. */}
      <Toggle
        size="icon-lg"
        aria-label="Lock the room"
        pressed={locked}
        onPressedChange={setLocked}
      >
        <LockToggleIcon on={!locked} size="md" keyhole />
      </Toggle>
    </div>
  );
}
